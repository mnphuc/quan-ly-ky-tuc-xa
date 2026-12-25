package vn.ptit.ktx.contract.service;

import feign.FeignException;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.contract.client.*;
import vn.ptit.ktx.contract.client.dto.RoomInfo;
import vn.ptit.ktx.contract.client.dto.StudentInfo;
import vn.ptit.ktx.contract.entity.*;
import vn.ptit.ktx.contract.repository.*;

@Service
@Transactional
@RequiredArgsConstructor
public class HousingService {
    private static final List<ContractStatus> OPEN = List.of(ContractStatus.PENDING, ContractStatus.ACTIVE);
    private final HousingRepository applications;
    private final ContractRepository contracts;
    private final StudentGateway students;
    private final RoomGateway rooms;
    private final RoomClient roomClient;
    private final HousingRules rules;

    public record Submit(@NotNull Long roomId, Long sourceId, LocalDate startDate, LocalDate endDate,
                         @NotBlank @Size(max = 500) String reason) {}
    public record Review(@NotNull Boolean approve, @Size(max = 500) String note,
                         @DecimalMin("0") @Digits(integer = 13, fraction = 2) BigDecimal deposit) {}

    @Transactional(readOnly = true)
    public PageResponse<HousingApplication> list(Long user, String role, String status, int page) {
        Long student = null;
        if ("STUDENT".equals(role)) student = students.getCurrentStudent(user).getId();
        else requireStaff(role);
        return PageResponse.from(applications.search(student, status, PageRequest.of(Math.max(0, page), 10)));
    }

    public HousingApplication submit(Long user, Submit request) {
        StudentInfo student = students.getCurrentStudent(user);
        if (applications.existsByStudentIdAndStatus(student.getId(), "WAITING")) {
            throw new BusinessException("Bạn đã có đơn chờ duyệt", HttpStatus.CONFLICT);
        }
        Contract source = current(student.getId(), request.sourceId());
        LocalDate start = source == null ? request.startDate() : rules.today();
        LocalDate end = source == null ? request.endDate() : source.getEndDate();
        if (start == null || end == null || start.isBefore(rules.today()) || !end.isAfter(start)) {
            throw new BusinessException("Ngày bắt đầu từ hôm nay và ngày kết thúc phải sau ngày bắt đầu");
        }
        RoomInfo room = checkRoom(student, request.roomId(), source, start, end);
        HousingApplication a = new HousingApplication();
        a.setStudentId(student.getId());
        a.setStudentName(student.getFullName());
        a.setStudentCode(student.getStudentCode());
        a.setRoomId(room.getId());
        a.setRoomLabel(label(room));
        a.setMonthlyFee(room.getPricePerMonth());
        a.setSourceId(request.sourceId());
        if (source != null) a.setSourceLabel(label(rooms.getRoom(source.getRoomId())));
        a.setStartDate(start);
        a.setEndDate(end);
        a.setReason(request.reason().strip());
        a.setStatus("WAITING");
        return applications.saveAndFlush(a);
    }

    public HousingApplication cancel(Long user, Long id) {
        HousingApplication a = waiting(id);
        if (!students.getCurrentStudent(user).getId().equals(a.getStudentId())) throw forbidden();
        a.setStatus("CANCELLED");
        return a;
    }

    public HousingApplication review(Long reviewer, String role, Long id, Review review) {
        requireStaff(role);
        HousingApplication a = waiting(id);
        String note = review.note() == null ? "" : review.note().strip();
        a.setDecision(note);
        a.setReviewedBy(reviewer);
        if (!review.approve()) {
            if (note.isBlank()) throw new BusinessException("Vui lòng nhập lý do từ chối");
            a.setStatus("REJECTED");
            return a;
        }
        StudentInfo student = students.getStudent(a.getStudentId());
        Contract source = current(student.getId(), a.getSourceId());
        LocalDate start = a.getStartDate().isBefore(rules.today()) ? rules.today() : a.getStartDate();
        if (!a.getEndDate().isAfter(start)) throw new BusinessException("Thời gian đăng ký đã hết");
        RoomInfo room = checkRoom(student, a.getRoomId(), source, start, a.getEndDate());
        if (room.getPricePerMonth().compareTo(a.getMonthlyFee()) != 0 || !label(room).equals(a.getRoomLabel())) {
            throw new BusinessException("Phòng hoặc giá đã thay đổi, vui lòng từ chối để sinh viên đăng ký lại");
        }
        if (source != null) {
            source.setStatus(ContractStatus.TERMINATED);
            source.setTransferOut(true);
            source.setActualEndDate(source.getStartDate().isBefore(start) ? start.minusDays(1) : null);
            contracts.flush();
        }
        Contract next = new Contract();
        next.setStudentId(student.getId());
        next.setContractCode("HD-" + UUID.randomUUID().toString().substring(0, 13).toUpperCase());
        next.setRoomId(room.getId());
        next.setStudentName(student.getFullName());
        next.setStudentCode(student.getStudentCode());
        next.setRoomNumber(room.getRoomNumber());
        next.setBuildingName(room.getBuildingName());
        next.setMonthlyFee(room.getPricePerMonth());
        next.setDeposit(source == null ? (review.deposit() == null ? BigDecimal.ZERO : review.deposit()) : source.getDeposit());
        next.setStartDate(start);
        next.setEndDate(a.getEndDate());
        next.setTransferIn(source != null);
        next.setStatus(ContractStatus.ACTIVE);
        contracts.saveAndFlush(next);
        a.setStatus("APPROVED");
        a.setStartDate(start);
        a.setContractId(next.getId());
        applications.flush();
        if (source == null) {
            RoomInfo held = rooms.increaseOccupancy(room.getId());
            if (!compatible(held, student) || held.getPricePerMonth().compareTo(a.getMonthlyFee()) != 0) {
                rooms.decreaseOccupancy(room.getId());
                throw new BusinessException("Điều kiện phòng vừa thay đổi");
            }
        } else {
            try {
                roomClient.transfer(source.getRoomId(), room.getId(), student.getGender(), a.getMonthlyFee());
            } catch (FeignException e) {
                throw new BusinessException("Không chuyển được chỗ, vui lòng kiểm tra lại hai phòng", HttpStatus.CONFLICT);
            }
        }
        return a;
    }

    private Contract current(Long student, Long sourceId) {
        var existing = contracts.findFirstByStudentIdAndStatusIn(student, OPEN);
        if (sourceId == null) {
            if (existing.isPresent()) throw new BusinessException("Sinh viên đã có hợp đồng mở", HttpStatus.CONFLICT);
            return null;
        }
        if (existing.isEmpty() || !sourceId.equals(existing.get().getId())) throw forbidden();
        Contract source = contracts.lock(sourceId).orElseThrow(HousingService::forbidden);
        if (source.getStatus() != ContractStatus.ACTIVE || source.getStartDate().isAfter(rules.today())
                || !source.getEndDate().isAfter(rules.today())) {
            throw new BusinessException("Chỉ chuyển phòng khi hợp đồng còn hiệu lực và đã bắt đầu");
        }
        return source;
    }

    private RoomInfo checkRoom(StudentInfo student, Long id, Contract source, LocalDate start, LocalDate end) {
        if (source != null) {
            if (id.equals(source.getRoomId())) throw new BusinessException("Vui lòng chọn phòng khác");
            rules.requireOpenPeriod(source.getRoomId(), start, end);
        }
        RoomInfo room = rooms.getRoom(id);
        if (!"AVAILABLE".equals(room.getStatus()) || room.getCurrentOccupancy() >= room.getCapacity()) {
            throw new BusinessException("Phòng không còn chỗ hoặc đang bảo trì", HttpStatus.CONFLICT);
        }
        if (!compatible(room, student)) throw new BusinessException("Phòng không phù hợp giới tính");
        rules.requireOpenPeriod(id, start, end);
        return room;
    }

    private boolean compatible(RoomInfo room, StudentInfo student) {
        return "ANY".equals(room.getGenderRestriction()) || student.getGender().equals(room.getGenderRestriction());
    }

    private String label(RoomInfo room) {
        return room.getBuildingName() + " · " + room.getRoomNumber();
    }

    private HousingApplication waiting(Long id) {
        var a = applications.lock(id).orElseThrow(() -> new ResourceNotFoundException("Đơn", id));
        if (!"WAITING".equals(a.getStatus())) throw new BusinessException("Đơn đã được xử lý", HttpStatus.CONFLICT);
        return a;
    }

    private static void requireStaff(String role) {
        if (!"ADMIN".equals(role) && !"MANAGER".equals(role)) throw forbidden();
    }

    private static BusinessException forbidden() {
        return new BusinessException("Không có quyền xử lý đơn này", HttpStatus.FORBIDDEN);
    }
}
