package vn.ptit.ktx.billing.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import lombok.Data;

@Data
public class UtilityReadingRequest {

    @NotNull
    private Long roomId;

    @NotNull
    @Min(1)
    @Max(12)
    private Integer month;

    @NotNull
    @Min(2000)
    @Max(2100)
    private Integer year;

    @NotNull
    @DecimalMin("0.0")
    private BigDecimal electricityOld;

    @NotNull
    @DecimalMin("0.0")
    private BigDecimal electricityNew;

    @NotNull
    @DecimalMin("0.0")
    private BigDecimal waterOld;

    @NotNull
    @DecimalMin("0.0")
    private BigDecimal waterNew;
}
