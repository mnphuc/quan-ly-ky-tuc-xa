package vn.ptit.ktx.billing.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class InvoiceResponse {

    private Long id;
    private String invoiceCode;
    private Long contractId;
    private Long roomId;
    private String roomNumber;
    private String buildingName;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private Integer month;
    private Integer year;
    private BigDecimal roomFee;
    private BigDecimal electricityFee;
    private BigDecimal waterFee;
    private BigDecimal serviceFee;
    private Integer sharedBy;
    private Integer daysStayed;
    private Integer periodDays;
    private BigDecimal totalAmount;
    private String status;
    private LocalDate dueDate;
    private LocalDateTime paidAt;
    private Long paidBy;
}
