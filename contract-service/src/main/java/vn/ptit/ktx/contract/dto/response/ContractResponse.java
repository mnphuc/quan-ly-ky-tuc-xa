package vn.ptit.ktx.contract.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ContractResponse {

    private Long id;
    private String contractCode;
    private Long studentId;
    private Long roomId;
    private LocalDate startDate;
    private LocalDate endDate;
    private BigDecimal monthlyFee;
    private BigDecimal deposit;
    private String status;
}
