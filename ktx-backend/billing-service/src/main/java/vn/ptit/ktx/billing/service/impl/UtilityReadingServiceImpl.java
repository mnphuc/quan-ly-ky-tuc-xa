package vn.ptit.ktx.billing.service.impl;

import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.billing.client.RoomGateway;
import vn.ptit.ktx.billing.dto.request.UtilityReadingRequest;
import vn.ptit.ktx.billing.dto.response.UtilityReadingResponse;
import vn.ptit.ktx.billing.entity.UtilityReading;
import vn.ptit.ktx.billing.mapper.UtilityReadingMapper;
import vn.ptit.ktx.billing.repository.InvoiceRepository;
import vn.ptit.ktx.billing.repository.UtilityReadingRepository;
import vn.ptit.ktx.billing.service.UtilityReadingService;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UtilityReadingServiceImpl implements UtilityReadingService {

    private final UtilityReadingRepository utilityReadingRepository;
    private final UtilityReadingMapper utilityReadingMapper;
    private final InvoiceRepository invoiceRepository;
    private final RoomGateway rooms;

    @Override
    @Transactional
    public UtilityReadingResponse save(UtilityReadingRequest request) {
        if (request.getElectricityNew().compareTo(request.getElectricityOld()) < 0) {
            throw new BusinessException("New electricity reading must not be lower than the old one");
        }
        if (request.getWaterNew().compareTo(request.getWaterOld()) < 0) {
            throw new BusinessException("New water reading must not be lower than the old one");
        }
        if (!rooms.findByIds(List.of(request.getRoomId())).containsKey(request.getRoomId())) {
            throw new BusinessException("Không xác minh được phòng ghi chỉ số điện nước");
        }
        Optional<UtilityReading> existing = utilityReadingRepository
                .lockPeriod(request.getRoomId(), request.getMonth(), request.getYear());
        if (existing.isPresent() && !sameValues(existing.get(), request)
                && invoiceRepository.existsByRoomIdAndMonthAndYear(
                        request.getRoomId(), request.getMonth(), request.getYear())) {
            throw new BusinessException(
                    "Utility reading for this period is already used by issued invoices and cannot be changed",
                    HttpStatus.CONFLICT);
        }
        YearMonth period = YearMonth.of(request.getYear(), request.getMonth());
        var prior = period.minusMonths(1);
        var next = period.plusMonths(1);
        utilityReadingRepository.findByRoomIdAndMonthAndYear(request.getRoomId(), prior.getMonthValue(), prior.getYear())
                .ifPresent(previous -> {
                    if (previous.getElectricityNew().compareTo(request.getElectricityOld()) != 0
                            || previous.getWaterNew().compareTo(request.getWaterOld()) != 0) {
                        throw new BusinessException("Chỉ số đầu kỳ không khớp chỉ số cuối tháng trước");
                    }
                });
        utilityReadingRepository.findByRoomIdAndMonthAndYear(request.getRoomId(), next.getMonthValue(), next.getYear())
                .ifPresent(following -> {
                    if (following.getElectricityOld().compareTo(request.getElectricityNew()) != 0
                            || following.getWaterOld().compareTo(request.getWaterNew()) != 0) {
                        throw new BusinessException("Chỉ số cuối kỳ không khớp chỉ số đầu tháng sau");
                    }
                });
        UtilityReading reading = existing.orElseGet(UtilityReading::new);
        utilityReadingMapper.apply(reading, request);
        return utilityReadingMapper.toResponse(utilityReadingRepository.save(reading));
    }

    private static boolean sameValues(UtilityReading reading, UtilityReadingRequest request) {
        return reading.getElectricityOld().compareTo(request.getElectricityOld()) == 0
                && reading.getElectricityNew().compareTo(request.getElectricityNew()) == 0
                && reading.getWaterOld().compareTo(request.getWaterOld()) == 0
                && reading.getWaterNew().compareTo(request.getWaterNew()) == 0;
    }

    @Override
    public List<UtilityReadingResponse> listByRoom(Long roomId) {
        return utilityReadingRepository.findByRoomIdOrderByYearDescMonthDesc(roomId).stream()
                .map(utilityReadingMapper::toResponse)
                .toList();
    }

    @Override
    public UtilityReadingResponse get(Long roomId, Integer month, Integer year) {
        return utilityReadingRepository.findByRoomIdAndMonthAndYear(roomId, month, year)
                .map(utilityReadingMapper::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Utility reading not found for room " + roomId + " in " + month + "/" + year));
    }
}
