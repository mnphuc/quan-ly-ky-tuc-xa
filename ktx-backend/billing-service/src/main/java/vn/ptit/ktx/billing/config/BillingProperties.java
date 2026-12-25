package vn.ptit.ktx.billing.config;

import java.math.BigDecimal;
import java.time.ZoneId;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties(prefix = "billing")
public class BillingProperties {

    public static final String TIME_ZONE = "Asia/Ho_Chi_Minh";
    public static final ZoneId ZONE_ID = ZoneId.of(TIME_ZONE);

    private BigDecimal waterPricePerCubicMeter = new BigDecimal("15000");
    private BigDecimal serviceFee = new BigDecimal("50000");
    private int dueDaysAfterMonthEnd = 15;
    private int personsPerNorm = 4;
}
