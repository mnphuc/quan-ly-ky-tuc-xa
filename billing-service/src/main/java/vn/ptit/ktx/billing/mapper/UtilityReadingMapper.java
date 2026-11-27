package vn.ptit.ktx.billing.mapper;

import org.springframework.stereotype.Component;
import vn.ptit.ktx.billing.dto.request.UtilityReadingRequest;
import vn.ptit.ktx.billing.dto.response.UtilityReadingResponse;
import vn.ptit.ktx.billing.entity.UtilityReading;

@Component
public class UtilityReadingMapper {

    public void apply(UtilityReading reading, UtilityReadingRequest request) {
        reading.setRoomId(request.getRoomId());
        reading.setMonth(request.getMonth());
        reading.setYear(request.getYear());
        reading.setElectricityOld(request.getElectricityOld());
        reading.setElectricityNew(request.getElectricityNew());
        reading.setWaterOld(request.getWaterOld());
        reading.setWaterNew(request.getWaterNew());
    }

    public UtilityReadingResponse toResponse(UtilityReading reading) {
        return UtilityReadingResponse.builder()
                .id(reading.getId())
                .roomId(reading.getRoomId())
                .month(reading.getMonth())
                .year(reading.getYear())
                .electricityOld(reading.getElectricityOld())
                .electricityNew(reading.getElectricityNew())
                .waterOld(reading.getWaterOld())
                .waterNew(reading.getWaterNew())
                .build();
    }
}
