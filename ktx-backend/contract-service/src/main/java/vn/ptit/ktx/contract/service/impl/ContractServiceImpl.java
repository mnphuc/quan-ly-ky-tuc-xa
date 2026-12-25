package vn.ptit.ktx.contract.service.impl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.common.security.SecurityHeaders;
import vn.ptit.ktx.contract.client.RoomGateway;
import vn.ptit.ktx.contract.client.StudentGateway;
import vn.ptit.ktx.contract.client.dto.RoomInfo;
import vn.ptit.ktx.contract.client.dto.StudentInfo;
import vn.ptit.ktx.contract.dto.request.ContractRequest;
import vn.ptit.ktx.contract.dto.response.ContractResponse;
import vn.ptit.ktx.contract.dto.response.RoomOccupantResponse;
import vn.ptit.ktx.contract.entity.Contract;
import vn.ptit.ktx.contract.entity.ContractStatus;
import vn.ptit.ktx.contract.mapper.ContractMapper;
import vn.ptit.ktx.contract.repository.ContractRepository;
import vn.ptit.ktx.contract.repository.ContractSpecifications;
import vn.ptit.ktx.contract.repository.HousingRepository;
import vn.ptit.ktx.contract.service.ContractService;
import vn.ptit.ktx.contract.service.HousingRules;
import vn.ptit.ktx.contract.state.ContractState;
import vn.ptit.ktx.contract.state.ContractStateFactory;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ContractServiceImpl implements ContractService {

    private static final List<ContractStatus> OPEN_STATUSES = List.of(ContractStatus.PENDING, ContractStatus.ACTIVE);
    private static final List<ContractStatus> OCCUPYING_STATUSES =
            List.of(ContractStatus.ACTIVE, ContractStatus.EXPIRED, ContractStatus.TERMINATED);

    private final ContractRepository contractRepository;
    private final HousingRepository applications;
    private final HousingRules rules;
    private final ContractMapper contractMapper;
    private final StudentGateway studentGateway;
    private final RoomGateway roomGateway;

    @Override
    @Transactional
    public ContractResponse create(ContractRequest request) {
        if (!request.getEndDate().isAfter(request.getStartDate())) {
            throw new BusinessException("End date must be after start date");
        }
        if (!request.getEndDate().isAfter(rules.today())) {
            throw new BusinessException("End date must be in the future");
        }
        StudentInfo student = studentGateway.getStudent(request.getStudentId());
        RoomInfo room = roomGateway.getRoom(request.getRoomId());
        ensureRoomAcceptsStudent(room, student);
        if (applications.existsByStudentIdAndStatus(student.getId(), "WAITING")) {
            throw new BusinessException("Hãy xử lý đơn đăng ký đang chờ trước khi lập hợp đồng", HttpStatus.CONFLICT);
        }
        if (contractRepository.existsByStudentIdAndStatusIn(student.getId(), OPEN_STATUSES)) {
            throw new BusinessException("Student already has an open contract", HttpStatus.CONFLICT);
        }

        rules.requireOpenPeriod(room.getId(), request.getStartDate(), request.getEndDate());
        Contract contract = new Contract();
        contract.setContractCode(generateCode());
        contract.setStudentId(student.getId());
        contract.setRoomId(room.getId());
        contract.setStudentName(student.getFullName());
        contract.setStudentCode(student.getStudentCode());
        contract.setRoomNumber(room.getRoomNumber());
        contract.setBuildingName(room.getBuildingName());
        contract.setStartDate(request.getStartDate());
        contract.setEndDate(request.getEndDate());
        contract.setMonthlyFee(room.getPricePerMonth());
        contract.setDeposit(request.getDeposit() == null ? BigDecimal.ZERO : request.getDeposit());
        contract.setStatus(ContractStatus.PENDING);

        Contract saved = contractRepository.saveAndFlush(contract);
        RoomInfo held = roomGateway.increaseOccupancy(room.getId());
        if (held.getPricePerMonth().compareTo(contract.getMonthlyFee()) != 0
                || (!"ANY".equals(held.getGenderRestriction()) && !student.getGender().equals(held.getGenderRestriction()))) {
            roomGateway.decreaseOccupancy(room.getId());
            throw new BusinessException("Điều kiện phòng vừa thay đổi, vui lòng chọn lại", HttpStatus.CONFLICT);
        }
        return toEnrichedResponse(saved);
    }

    @Override
    public ContractResponse getById(Long userId, String role, Long id) {
        Long callerStudentId = resolveCallerStudentId(userId, role);
        Contract contract = findOrThrow(id);
        if (callerStudentId != null && !callerStudentId.equals(contract.getStudentId())) {
            throw new BusinessException("Access denied", HttpStatus.FORBIDDEN);
        }
        return toEnrichedResponse(contract);
    }

    @Override
    public PageResponse<ContractResponse> list(
            Long userId, String role, Long studentId, Long roomId, ContractStatus status, Pageable pageable) {
        Long callerStudentId = resolveCallerStudentId(userId, role);
        Long effectiveStudentId = callerStudentId != null ? callerStudentId : studentId;
        Page<ContractResponse> page = contractRepository
                .findAll(ContractSpecifications.filter(effectiveStudentId, roomId, status), pageable)
                .map(contractMapper::toResponse);
        enrich(page.getContent());
        return PageResponse.from(page);
    }

    @Override
    @Transactional
    public ContractResponse approve(Long id) {
        Contract contract = lockContract(id);
        if (contract.getEndDate().isBefore(rules.today())) throw new BusinessException("Hợp đồng đã quá hạn");
        rules.requireOpenPeriod(contract.getRoomId(), contract.getStartDate(), contract.getEndDate());
        contract.setStatus(ContractStateFactory.of(contract.getStatus()).approve());
        return toEnrichedResponse(contractRepository.save(contract));
    }

    @Override
    @Transactional
    public ContractResponse terminate(Long id) {
        Contract contract = lockContract(id);
        ContractState current = ContractStateFactory.of(contract.getStatus());
        ContractStatus next = current.terminate();
        if (contract.getStatus() == ContractStatus.ACTIVE) {
            LocalDate today = rules.today();
            if (today.isBefore(contract.getStartDate())) {
                contract.setActualEndDate(null);
            } else {
                contract.setActualEndDate(today.isBefore(contract.getEndDate()) ? today : contract.getEndDate());
            }
        }
        contract.setStatus(next);
        contractRepository.saveAndFlush(contract);
        releaseRoomSlot(contract, current);
        return toEnrichedResponse(contract);
    }

    @Override
    @Transactional
    public ContractResponse expire(Long id) {
        Contract contract = lockContract(id);
        ContractState current = ContractStateFactory.of(contract.getStatus());
        if (!contract.getEndDate().isBefore(rules.today())) throw new BusinessException("Hợp đồng chưa hết hạn");
        ContractStatus next = current.expire();
        contract.setStatus(next);
        contractRepository.saveAndFlush(contract);
        releaseRoomSlot(contract, current);
        return toEnrichedResponse(contract);
    }

    @Override
    public boolean hasOpenContract(Long studentId) {
        return contractRepository.existsByStudentIdAndStatusIn(studentId, OPEN_STATUSES)
                || applications.existsByStudentIdAndStatus(studentId, "WAITING");
    }

    @Override
    public List<RoomOccupantResponse> findOccupantsInRoom(Long roomId, int month, int year) {
        YearMonth period = YearMonth.of(year, month);
        LocalDate periodStart = period.atDay(1);
        return contractRepository
                .findByRoomIdAndStatusInAndStartDateLessThanEqualOrderByIdAsc(
                        roomId, OCCUPYING_STATUSES, period.atEndOfMonth())
                .stream()
                .filter(contract -> {
                    LocalDate occupiedUntil = occupiedUntil(contract);
                    return occupiedUntil != null && !occupiedUntil.isBefore(periodStart);
                })
                .map(contract -> RoomOccupantResponse.builder()
                        .contractId(contract.getId())
                        .studentId(contract.getStudentId())
                        .startDate(contract.getStartDate())
                        .endDate(occupiedUntil(contract))
                        .status(contract.getStatus().name())
                        .build())
                .toList();
    }

    private static LocalDate occupiedUntil(Contract contract) {
        if (contract.getActualEndDate() != null) {
            return contract.getActualEndDate();
        }
        return contract.getStatus() == ContractStatus.TERMINATED ? null : contract.getEndDate();
    }

    @Override
    public List<Long> findEndedActiveContractIds() {
        return findEndedIds(ContractStatus.ACTIVE);
    }

    @Override
    public List<Long> findEndedPendingContractIds() {
        return findEndedIds(ContractStatus.PENDING);
    }

    private List<Long> findEndedIds(ContractStatus status) {
        return contractRepository.findByStatusAndEndDateBefore(status, rules.today()).stream()
                .map(Contract::getId)
                .toList();
    }

    private Long resolveCallerStudentId(Long userId, String role) {
        if (!SecurityHeaders.ROLE_STUDENT.equals(role)) {
            return null;
        }
        if (userId == null) {
            throw new BusinessException("Access denied", HttpStatus.FORBIDDEN);
        }
        return studentGateway.getCurrentStudent(userId).getId();
    }

    private ContractResponse toEnrichedResponse(Contract contract) {
        ContractResponse response = contractMapper.toResponse(contract);
        enrich(List.of(response));
        return response;
    }

    private void enrich(List<ContractResponse> responses) {
        if (responses.stream().allMatch(r -> r.getStudentName() != null && r.getRoomNumber() != null)) {
            return;
        }
        Set<Long> studentIds = responses.stream().map(ContractResponse::getStudentId).collect(Collectors.toSet());
        Set<Long> roomIds = responses.stream().map(ContractResponse::getRoomId).collect(Collectors.toSet());
        Map<Long, StudentInfo> students = studentGateway.findByIds(studentIds);
        Map<Long, RoomInfo> rooms = roomGateway.findByIds(roomIds);
        for (ContractResponse response : responses) {
            StudentInfo student = students.get(response.getStudentId());
            if (student != null && response.getStudentName() == null) {
                response.setStudentCode(student.getStudentCode());
                response.setStudentName(student.getFullName());
            }
            RoomInfo room = rooms.get(response.getRoomId());
            if (room != null && response.getRoomNumber() == null) {
                response.setRoomNumber(room.getRoomNumber());
                response.setBuildingName(room.getBuildingName());
            }
        }
    }

    private void releaseRoomSlot(Contract contract, ContractState current) {
        if (current.holdsRoomSlot()) {
            roomGateway.decreaseOccupancy(contract.getRoomId());
        }
    }

    private void ensureRoomAcceptsStudent(RoomInfo room, StudentInfo student) {
        if (!"AVAILABLE".equals(room.getStatus())) {
            throw new BusinessException("Room is not available", HttpStatus.CONFLICT);
        }
        String restriction = room.getGenderRestriction();
        if (restriction != null && !"ANY".equals(restriction) && !restriction.equals(student.getGender())) {
            throw new BusinessException("Room gender restriction does not match the student", HttpStatus.CONFLICT);
        }
    }

    private String generateCode() {
        String date = rules.today().format(DateTimeFormatter.BASIC_ISO_DATE);
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        return "HD" + date + "-" + suffix;
    }

    private Contract lockContract(Long id) {
        return contractRepository.lock(id).orElseThrow(() -> new ResourceNotFoundException("Contract", id));
    }

    private Contract findOrThrow(Long id) {
        return contractRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Contract", id));
    }
}
