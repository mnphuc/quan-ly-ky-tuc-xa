package vn.ptit.ktx.billing.strategy;

import java.math.BigDecimal;

public interface FeeCalculationStrategy {

    FeeType type();

    BigDecimal calculate(BigDecimal usage, BigDecimal normFactor);
}
