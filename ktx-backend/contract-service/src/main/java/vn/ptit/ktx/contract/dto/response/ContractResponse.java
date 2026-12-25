package vn.ptit.ktx.contract.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ContractResponse {

    private Long id;
    private String contractCode;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private Long roomId;
    private String roomNumber;
    private String buildingName;
    private LocalDate startDate;
    private LocalDate endDate;
    private LocalDate actualEndDate;
    private BigDecimal monthlyFee;
    private BigDecimal deposit;
    private String status;
    private boolean transferIn;
    private boolean transferOut;
    private String signedFileName;
    private Long signedFileSize;
    private LocalDateTime signedUploadedAt;
}
