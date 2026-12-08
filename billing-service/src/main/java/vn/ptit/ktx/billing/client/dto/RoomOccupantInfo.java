package vn.ptit.ktx.billing.client.dto;

import java.time.LocalDate;
import lombok.Data;

@Data
public class RoomOccupantInfo {

    private Long contractId;
    private Long studentId;
    private LocalDate startDate;
    private LocalDate endDate;
    private String status;
}
