package vn.ptit.ktx.billing.dto.response;

import java.math.BigDecimal;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class UtilityReadingResponse {

    private Long id;
    private Long roomId;
    private Integer month;
    private Integer year;
    private BigDecimal electricityOld;
    private BigDecimal electricityNew;
    private BigDecimal waterOld;
    private BigDecimal waterNew;
}
