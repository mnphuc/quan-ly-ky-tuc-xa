package vn.ptit.ktx.billing.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.billing.allocation.ProRataAllocator;
import vn.ptit.ktx.billing.client.ContractGateway;
import vn.ptit.ktx.billing.client.dto.RoomOccupantInfo;
import vn.ptit.ktx.billing.config.BillingProperties;
import vn.ptit.ktx.billing.entity.RoomUtilityBill;
import vn.ptit.ktx.billing.entity.UtilityAllocation;
import vn.ptit.ktx.billing.entity.UtilityReading;
import vn.ptit.ktx.billing.repository.RoomUtilityBillRepository;
import vn.ptit.ktx.billing.repository.UtilityAllocationRepository;
import vn.ptit.ktx.billing.repository.UtilityReadingRepository;
import vn.ptit.ktx.billing.service.RoomUtilityBillService;
import vn.ptit.ktx.billing.strategy.FeeStrategyFactory;
import vn.ptit.ktx.billing.strategy.FeeType;
import vn.ptit.ktx.common.exception.BusinessException;

@Service
@RequiredArgsConstructor
public class RoomUtilityBillServiceImpl implements RoomUtilityBillService {

    private final RoomUtilityBillRepository roomUtilityBillRepository;
    private final UtilityAllocationRepository utilityAllocationRepository;
    private final UtilityReadingRepository utilityReadingRepository;
    private final ContractGateway contractGateway;
    private final FeeStrategyFactory feeStrategyFactory;
    private final BillingProperties properties;

    @Override
    @Transactional
    public RoomUtilityBill getOrFinalize(Long roomId, int month, int year) {
        return roomUtilityBillRepository.findByRoomIdAndMonthAndYear(roomId, month, year)
                .orElseGet(() -> finalizeBill(roomId, month, year));
    }

    private RoomUtilityBill finalizeBill(Long roomId, int month, int year) {
        UtilityReading reading = utilityReadingRepository.findByRoomIdAndMonthAndYear(roomId, month, year)
                .orElseThrow(() -> new BusinessException(
                        "Utility reading for this room and period has not been recorded"));

        YearMonth period = YearMonth.of(year, month);
        List<RoomOccupantInfo> occupants = contractGateway.findOccupants(roomId, month, year);
        Map<Long, Integer> daysByContract = new HashMap<>();
        Map<Long, Long> studentByContract = new HashMap<>();
        for (RoomOccupantInfo occupant : occupants) {
            int days = daysInPeriod(occupant.getStartDate(), occupant.getEndDate(), period);
            if (days > 0) {
                daysByContract.put(occupant.getContractId(), days);
                studentByContract.put(occupant.getContractId(), occupant.getStudentId());
            }
        }
        if (daysByContract.isEmpty()) {
            throw new BusinessException(
                    "No student occupied this room in the billing period", HttpStatus.CONFLICT);
        }

        int occupantCount = (int) studentByContract.values().stream().distinct().count();
        BigDecimal normFactor = BigDecimal.valueOf(occupantCount)
                .divide(BigDecimal.valueOf(properties.getPersonsPerNorm()), 4, RoundingMode.HALF_UP);
        BigDecimal electricityAmount = feeStrategyFactory.getStrategy(FeeType.ELECTRICITY)
                .calculate(reading.electricityUsage(), normFactor)
                .setScale(0, RoundingMode.HALF_UP);
        BigDecimal waterAmount = feeStrategyFactory.getStrategy(FeeType.WATER)
                .calculate(reading.waterUsage(), normFactor)
                .setScale(0, RoundingMode.HALF_UP);

        RoomUtilityBill bill = new RoomUtilityBill();
        bill.setRoomId(roomId);
        bill.setMonth(month);
        bill.setYear(year);
        bill.setElectricityUsage(reading.electricityUsage());
        bill.setWaterUsage(reading.waterUsage());
        bill.setElectricityAmount(electricityAmount);
        bill.setWaterAmount(waterAmount);
        bill.setOccupantCount(occupantCount);
        bill.setNormFactor(normFactor);
        bill.setPeriodDays(period.lengthOfMonth());
        bill.setTotalPersonDays(daysByContract.values().stream().mapToInt(Integer::intValue).sum());
        RoomUtilityBill saved = roomUtilityBillRepository.save(bill);

        Map<Long, BigDecimal> electricityShares = ProRataAllocator.allocate(electricityAmount, daysByContract);
        Map<Long, BigDecimal> waterShares = ProRataAllocator.allocate(waterAmount, daysByContract);
        List<UtilityAllocation> allocations = daysByContract.entrySet().stream()
                .map(entry -> {
                    UtilityAllocation allocation = new UtilityAllocation();
                    allocation.setRoomBillId(saved.getId());
                    allocation.setContractId(entry.getKey());
                    allocation.setStudentId(studentByContract.get(entry.getKey()));
                    allocation.setDaysStayed(entry.getValue());
                    allocation.setElectricityShare(electricityShares.get(entry.getKey()));
                    allocation.setWaterShare(waterShares.get(entry.getKey()));
                    return allocation;
                })
                .toList();
        utilityAllocationRepository.saveAll(allocations);
        return saved;
    }

    private static int daysInPeriod(LocalDate start, LocalDate end, YearMonth period) {
        LocalDate from = start.isAfter(period.atDay(1)) ? start : period.atDay(1);
        LocalDate to = end.isBefore(period.atEndOfMonth()) ? end : period.atEndOfMonth();
        return to.isBefore(from) ? 0 : (int) ChronoUnit.DAYS.between(from, to) + 1;
    }
}
