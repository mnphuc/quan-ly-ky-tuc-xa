package vn.ptit.ktx.contract.service.impl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.contract.client.RoomGateway;
import vn.ptit.ktx.contract.client.StudentGateway;
import vn.ptit.ktx.contract.client.dto.RoomInfo;
import vn.ptit.ktx.contract.client.dto.StudentInfo;
import vn.ptit.ktx.contract.dto.request.ContractRequest;
import vn.ptit.ktx.contract.dto.response.ContractResponse;
import vn.ptit.ktx.contract.entity.Contract;
import vn.ptit.ktx.contract.entity.ContractStatus;
import vn.ptit.ktx.contract.mapper.ContractMapper;
import vn.ptit.ktx.contract.repository.ContractRepository;
import vn.ptit.ktx.contract.repository.ContractSpecifications;
import vn.ptit.ktx.contract.service.ContractService;
import vn.ptit.ktx.contract.state.ContractState;
import vn.ptit.ktx.contract.state.ContractStateFactory;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ContractServiceImpl implements ContractService {

    private static final List<ContractStatus> OPEN_STATUSES = List.of(ContractStatus.PENDING, ContractStatus.ACTIVE);

    private final ContractRepository contractRepository;
    private final ContractMapper contractMapper;
    private final StudentGateway studentGateway;
    private final RoomGateway roomGateway;

    @Override
    @Transactional
    public ContractResponse create(ContractRequest request) {
        if (!request.getEndDate().isAfter(request.getStartDate())) {
            throw new BusinessException("End date must be after start date");
        }
        StudentInfo student = studentGateway.getStudent(request.getStudentId());
        RoomInfo room = roomGateway.getRoom(request.getRoomId());
        ensureRoomAcceptsStudent(room, student);
        if (contractRepository.existsByStudentIdAndStatusIn(student.getId(), OPEN_STATUSES)) {
            throw new BusinessException("Student already has an open contract", HttpStatus.CONFLICT);
        }

        Contract contract = new Contract();
        contract.setContractCode(generateCode());
        contract.setStudentId(student.getId());
        contract.setRoomId(room.getId());
        contract.setStartDate(request.getStartDate());
        contract.setEndDate(request.getEndDate());
        contract.setMonthlyFee(room.getPricePerMonth());
        contract.setDeposit(request.getDeposit() == null ? BigDecimal.ZERO : request.getDeposit());
        contract.setStatus(ContractStatus.PENDING);

        roomGateway.increaseOccupancy(room.getId());
        try {
            return contractMapper.toResponse(contractRepository.saveAndFlush(contract));
        } catch (RuntimeException e) {
            roomGateway.decreaseOccupancy(room.getId());
            throw e;
        }
    }

    @Override
    public ContractResponse getById(Long id) {
        return contractMapper.toResponse(findOrThrow(id));
    }

    @Override
    public PageResponse<ContractResponse> list(
            Long studentId, Long roomId, ContractStatus status, Pageable pageable) {
        return PageResponse.from(
                contractRepository.findAll(ContractSpecifications.filter(studentId, roomId, status), pageable)
                        .map(contractMapper::toResponse));
    }

    @Override
    @Transactional
    public ContractResponse approve(Long id) {
        Contract contract = findOrThrow(id);
        contract.setStatus(ContractStateFactory.of(contract.getStatus()).approve());
        return contractMapper.toResponse(contractRepository.save(contract));
    }

    @Override
    @Transactional
    public ContractResponse terminate(Long id) {
        Contract contract = findOrThrow(id);
        ContractState current = ContractStateFactory.of(contract.getStatus());
        ContractStatus next = current.terminate();
        releaseRoomSlot(contract, current);
        contract.setStatus(next);
        return contractMapper.toResponse(contractRepository.save(contract));
    }

    @Override
    @Transactional
    public ContractResponse expire(Long id) {
        Contract contract = findOrThrow(id);
        ContractState current = ContractStateFactory.of(contract.getStatus());
        ContractStatus next = current.expire();
        releaseRoomSlot(contract, current);
        contract.setStatus(next);
        return contractMapper.toResponse(contractRepository.save(contract));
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
        String date = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        return "HD" + date + "-" + suffix;
    }

    private Contract findOrThrow(Long id) {
        return contractRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Contract", id));
    }
}
