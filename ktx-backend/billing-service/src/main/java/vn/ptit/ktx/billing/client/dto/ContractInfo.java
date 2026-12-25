package vn.ptit.ktx.billing.client.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Data;

@Data
public class ContractInfo {

    private Long id;
    private String contractCode;
    private Long studentId;
    private Long roomId;
    private LocalDate startDate;
    private LocalDate endDate;
    private LocalDate actualEndDate;
    private BigDecimal monthlyFee;
    private String status;
    private String studentName;
    private String studentCode;
    private String roomNumber;
    private String buildingName;
    private boolean transferIn;
    private boolean transferOut;
}
