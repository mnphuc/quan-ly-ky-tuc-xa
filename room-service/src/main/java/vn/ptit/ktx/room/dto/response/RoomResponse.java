package vn.ptit.ktx.room.dto.response;

import java.math.BigDecimal;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class RoomResponse {

    private Long id;
    private Long buildingId;
    private String buildingCode;
    private String buildingName;
    private String genderRestriction;
    private String roomNumber;
    private Integer floor;
    private String roomType;
    private Integer capacity;
    private Integer currentOccupancy;
    private BigDecimal pricePerMonth;
    private String status;
}
