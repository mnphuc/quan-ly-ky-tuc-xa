package vn.ptit.ktx.billing.strategy;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class FeeStrategyFactory {

    private final Map<FeeType, FeeCalculationStrategy> strategies = new EnumMap<>(FeeType.class);

    public FeeStrategyFactory(List<FeeCalculationStrategy> availableStrategies) {
        availableStrategies.forEach(strategy -> strategies.put(strategy.type(), strategy));
    }

    public FeeCalculationStrategy getStrategy(FeeType type) {
        FeeCalculationStrategy strategy = strategies.get(type);
        if (strategy == null) {
            throw new IllegalStateException("No fee strategy registered for " + type);
        }
        return strategy;
    }
}
