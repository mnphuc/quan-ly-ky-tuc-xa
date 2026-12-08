package vn.ptit.ktx.billing.config;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties(prefix = "billing")
public class BillingProperties {

    private BigDecimal waterPricePerCubicMeter = new BigDecimal("15000");
    private BigDecimal serviceFee = new BigDecimal("50000");
    private int dueDaysAfterMonthEnd = 15;
    private int personsPerNorm = 4;
}
