package vn.ptit.ktx.billing.strategy;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class TieredElectricityFeeStrategy implements FeeCalculationStrategy {

    private record Tier(BigDecimal upperBound, BigDecimal pricePerKwh) {
    }

    private static final List<Tier> TIERS = List.of(
            new Tier(new BigDecimal("50"), new BigDecimal("1984")),
            new Tier(new BigDecimal("100"), new BigDecimal("2050")),
            new Tier(new BigDecimal("200"), new BigDecimal("2380")),
            new Tier(new BigDecimal("300"), new BigDecimal("2998")),
            new Tier(new BigDecimal("400"), new BigDecimal("3350")),
            new Tier(null, new BigDecimal("3460")));

    @Override
    public FeeType type() {
        return FeeType.ELECTRICITY;
    }

    @Override
    public BigDecimal calculate(BigDecimal usage, BigDecimal normFactor) {
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal lowerBound = BigDecimal.ZERO;
        for (Tier tier : TIERS) {
            if (usage.compareTo(lowerBound) <= 0) {
                break;
            }
            BigDecimal bound = tier.upperBound() == null ? null : tier.upperBound().multiply(normFactor);
            BigDecimal upper = bound == null || usage.compareTo(bound) < 0 ? usage : bound;
            total = total.add(upper.subtract(lowerBound).multiply(tier.pricePerKwh()));
            lowerBound = upper;
        }
        return total.setScale(2, RoundingMode.HALF_UP);
    }
}
