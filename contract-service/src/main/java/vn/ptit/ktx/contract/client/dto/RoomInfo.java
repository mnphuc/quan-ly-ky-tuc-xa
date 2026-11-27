package vn.ptit.ktx.contract.client.dto;

import java.math.BigDecimal;
import lombok.Data;

@Data
public class RoomInfo {

    private Long id;
    private String roomNumber;
    private String buildingName;
    private String genderRestriction;
    private BigDecimal pricePerMonth;
    private Integer capacity;
    private Integer currentOccupancy;
    private String status;
}
