package vn.ptit.ktx.contract.dto.response;

import java.time.LocalDate;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class RoomOccupantResponse {

    private Long contractId;
    private Long studentId;
    private LocalDate startDate;
    private LocalDate endDate;
    private String status;
}
