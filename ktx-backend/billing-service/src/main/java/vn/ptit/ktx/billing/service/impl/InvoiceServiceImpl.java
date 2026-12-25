package vn.ptit.ktx.billing.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZonedDateTime;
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
import vn.ptit.ktx.billing.client.ContractGateway;
import vn.ptit.ktx.billing.client.RoomGateway;
import vn.ptit.ktx.billing.client.StudentGateway;
import vn.ptit.ktx.billing.client.dto.ContractInfo;
import vn.ptit.ktx.billing.client.dto.RoomInfo;
import vn.ptit.ktx.billing.client.dto.StudentInfo;
import vn.ptit.ktx.billing.config.BillingProperties;
import vn.ptit.ktx.billing.dto.request.GenerateInvoiceRequest;
import vn.ptit.ktx.billing.dto.response.InvoiceResponse;
import vn.ptit.ktx.billing.dto.response.InvoiceSummary;
import vn.ptit.ktx.billing.entity.Invoice;
import vn.ptit.ktx.billing.entity.InvoiceStatus;
import vn.ptit.ktx.billing.entity.RoomUtilityBill;
import vn.ptit.ktx.billing.entity.UtilityAllocation;
import vn.ptit.ktx.billing.mapper.InvoiceMapper;
import vn.ptit.ktx.billing.repository.InvoiceRepository;
import vn.ptit.ktx.billing.repository.InvoiceSpecifications;
import vn.ptit.ktx.billing.repository.UtilityAllocationRepository;
import vn.ptit.ktx.billing.service.InvoiceService;
import vn.ptit.ktx.billing.service.RoomUtilityBillService;
import vn.ptit.ktx.billing.service.UtilityReadingService;
import vn.ptit.ktx.billing.strategy.FeeStrategyFactory;
import vn.ptit.ktx.billing.strategy.FeeType;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.common.security.SecurityHeaders;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InvoiceServiceImpl implements InvoiceService {

    private static final Set<String> BILLABLE_STATUSES = Set.of("ACTIVE", "EXPIRED", "TERMINATED");

    private final InvoiceRepository invoiceRepository;
    private final UtilityReadingService readings;
    private final RoomUtilityBillService roomUtilityBillService;
    private final UtilityAllocationRepository utilityAllocationRepository;
    private final ContractGateway contractGateway;
    private final StudentGateway studentGateway;
    private final RoomGateway roomGateway;
    private final FeeStrategyFactory feeStrategyFactory;
    private final InvoiceMapper invoiceMapper;
    private final BillingProperties properties;

    @Override
    @Transactional
    public InvoiceResponse generate(GenerateInvoiceRequest request) {
        ContractInfo contract = contractGateway.getContract(request.getContractId());
        if (!BILLABLE_STATUSES.contains(contract.getStatus())
                || ("TERMINATED".equals(contract.getStatus()) && contract.getActualEndDate() == null)) {
            throw new BusinessException(
                    "Invoices can only be generated for active, expired or terminated contracts",
                    HttpStatus.CONFLICT);
        }
        YearMonth period = YearMonth.of(request.getYear(), request.getMonth());
        LocalDate occupiedUntil = contract.getActualEndDate() != null
                ? contract.getActualEndDate()
                : contract.getEndDate();
        if (contract.getStartDate().isAfter(period.atEndOfMonth()) || occupiedUntil.isBefore(period.atDay(1))) {
            throw new BusinessException("The billing period is outside the contract term", HttpStatus.CONFLICT);
        }
        if (invoiceRepository.existsByContractIdAndMonthAndYear(
                contract.getId(), request.getMonth(), request.getYear())) {
            throw new BusinessException("Invoice already exists for this contract and period", HttpStatus.CONFLICT);
        }
        var reading = request.getReading();
        if (reading != null) {
            if (!contract.getRoomId().equals(reading.getRoomId()) || !request.getYear().equals(reading.getYear())
                    || !request.getMonth().equals(reading.getMonth())) {
                throw new BusinessException("Phòng và kỳ điện nước phải trùng với hóa đơn");
            }
            readings.save(reading);
        }
        RoomUtilityBill bill = roomUtilityBillService.getOrFinalize(
                contract.getRoomId(), request.getMonth(), request.getYear());
        UtilityAllocation allocation = utilityAllocationRepository
                .findByRoomBillIdAndContractId(bill.getId(), contract.getId())
                .orElseThrow(() -> new BusinessException(
                        "This contract is not part of the room's finalized utility bill for this period",
                        HttpStatus.CONFLICT));

        BigDecimal roomFee = contract.getMonthlyFee();
        BigDecimal electricityFee = allocation.getElectricityShare();
        BigDecimal waterFee = allocation.getWaterShare();
        BigDecimal serviceFee = feeStrategyFactory.getStrategy(FeeType.SERVICE)
                .calculate(BigDecimal.ONE, BigDecimal.ONE);

        if ((contract.isTransferIn() && YearMonth.from(contract.getStartDate()).equals(period))
                || (contract.isTransferOut() && YearMonth.from(occupiedUntil).equals(period))) {
            BigDecimal days = BigDecimal.valueOf(allocation.getDaysStayed());
            BigDecimal length = BigDecimal.valueOf(period.lengthOfMonth());
            roomFee = roomFee.multiply(days).divide(length, 0, RoundingMode.HALF_UP);
            serviceFee = serviceFee.multiply(days).divide(length, 0, RoundingMode.HALF_UP);
        }

        Invoice invoice = new Invoice();
        invoice.setInvoiceCode(generateCode(request.getMonth(), request.getYear()));
        invoice.setContractId(contract.getId());
        invoice.setRoomId(contract.getRoomId());
        invoice.setStudentId(contract.getStudentId());
        invoice.setMonth(request.getMonth());
        invoice.setYear(request.getYear());
        invoice.setStudentName(contract.getStudentName());
        invoice.setStudentCode(contract.getStudentCode());
        invoice.setRoomNumber(contract.getRoomNumber());
        invoice.setBuildingName(contract.getBuildingName());
        invoice.setRoomFee(roomFee);
        invoice.setElectricityFee(electricityFee);
        invoice.setWaterFee(waterFee);
        invoice.setServiceFee(serviceFee);
        invoice.setSharedBy(bill.getOccupantCount());
        invoice.setDaysStayed(allocation.getDaysStayed());
        invoice.setPeriodDays(bill.getPeriodDays());
        invoice.setTotalAmount(roomFee.add(electricityFee).add(waterFee).add(serviceFee));
        invoice.setStatus(InvoiceStatus.UNPAID);
        invoice.setDueDate(YearMonth.of(request.getYear(), request.getMonth())
                .atEndOfMonth()
                .plusDays(properties.getDueDaysAfterMonthEnd()));
        invoice.setStatus(invoice.statusOn(LocalDate.now(BillingProperties.ZONE_ID)));
        return toEnrichedResponse(invoiceRepository.save(invoice));
    }

    @Override
    public InvoiceResponse getById(Long userId, String role, Long id) {
        Long callerStudentId = resolveCallerStudentId(userId, role);
        Invoice invoice = findOrThrow(id);
        ensureOwnedBy(callerStudentId, invoice);
        return toEnrichedResponse(invoice);
    }

    @Override
    public PageResponse<InvoiceResponse> list(
            Long userId, String role, Long contractId, Long studentId, Long roomId, InvoiceStatus status,
            Integer month, Integer year, Pageable pageable) {
        Long callerStudentId = resolveCallerStudentId(userId, role);
        Long effectiveStudentId = callerStudentId != null ? callerStudentId : studentId;
        LocalDate today = LocalDate.now(BillingProperties.ZONE_ID);
        Page<InvoiceResponse> page = invoiceRepository
                .findAll(
                        InvoiceSpecifications.filter(contractId, effectiveStudentId, roomId, status, month, year, today),
                        pageable)
                .map(invoice -> invoiceMapper.toResponse(invoice, today));
        enrich(page.getContent());
        return PageResponse.from(page);
    }

    @Override
    public InvoiceSummary summary(Long userId, String role) {
        Long studentId = resolveCallerStudentId(userId, role);
        return invoiceRepository.summarize(studentId, LocalDate.now(BillingProperties.ZONE_ID));
    }

    @Override
    @Transactional
    public InvoiceResponse pay(Long id, Long userId) {
        Invoice invoice = invoiceRepository.lock(id).orElseThrow(() -> new ResourceNotFoundException("Invoice", id));
        if (invoice.getStatus() == InvoiceStatus.PAID) {
            throw new BusinessException("Invoice has already been paid", HttpStatus.CONFLICT);
        }
        invoice.setStatus(InvoiceStatus.PAID);
        invoice.setPaidAt(LocalDateTime.now(BillingProperties.ZONE_ID));
        invoice.setPaidBy(userId);
        return toEnrichedResponse(invoiceRepository.save(invoice));
    }

    @Override
    @Transactional
    public int markOverdueInvoices() {
        ZonedDateTime now = ZonedDateTime.now(BillingProperties.ZONE_ID);
        return invoiceRepository.transitionOverdue(
                InvoiceStatus.UNPAID, InvoiceStatus.OVERDUE, now.toLocalDate(), LocalDateTime.now());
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

    private void ensureOwnedBy(Long callerStudentId, Invoice invoice) {
        if (callerStudentId != null && !callerStudentId.equals(invoice.getStudentId())) {
            throw new BusinessException("Access denied", HttpStatus.FORBIDDEN);
        }
    }

    private InvoiceResponse toEnrichedResponse(Invoice invoice) {
        InvoiceResponse response = invoiceMapper.toResponse(invoice, LocalDate.now(BillingProperties.ZONE_ID));
        enrich(List.of(response));
        return response;
    }

    private void enrich(List<InvoiceResponse> responses) {
        if (responses.stream().allMatch(r -> r.getStudentName() != null && r.getRoomNumber() != null)) {
            return;
        }
        Set<Long> studentIds = responses.stream().map(InvoiceResponse::getStudentId).collect(Collectors.toSet());
        Set<Long> roomIds = responses.stream().map(InvoiceResponse::getRoomId).collect(Collectors.toSet());
        Map<Long, StudentInfo> students = studentGateway.findByIds(studentIds);
        Map<Long, RoomInfo> rooms = roomGateway.findByIds(roomIds);
        for (InvoiceResponse response : responses) {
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

    private String generateCode(int month, int year) {
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        return String.format("INV%04d%02d-%s", year, month, suffix);
    }

    private Invoice findOrThrow(Long id) {
        return invoiceRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Invoice", id));
    }
}
