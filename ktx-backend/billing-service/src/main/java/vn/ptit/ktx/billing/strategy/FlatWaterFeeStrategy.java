package vn.ptit.ktx.billing.strategy;

import java.math.BigDecimal;
import java.math.RoundingMode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.billing.config.BillingProperties;

@Component
@RequiredArgsConstructor
public class FlatWaterFeeStrategy implements FeeCalculationStrategy {

    private final BillingProperties properties;

    @Override
    public FeeType type() {
        return FeeType.WATER;
    }

    @Override
    public BigDecimal calculate(BigDecimal usage, BigDecimal normFactor) {
        return usage.multiply(properties.getWaterPricePerCubicMeter()).setScale(2, RoundingMode.HALF_UP);
    }
}
