package vn.ptit.ktx.billing.allocation;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public final class ProRataAllocator {

    private ProRataAllocator() {
    }

    public static Map<Long, BigDecimal> allocate(BigDecimal total, Map<Long, Integer> weights) {
        long amount = total.setScale(0, RoundingMode.HALF_UP).longValueExact();
        long totalWeight = weights.values().stream().mapToLong(Integer::longValue).sum();
        if (totalWeight <= 0) {
            throw new IllegalArgumentException("Total weight must be positive");
        }
        Map<Long, Long> shares = new LinkedHashMap<>();
        List<Map.Entry<Long, Long>> remainders = new ArrayList<>();
        long allocated = 0;
        for (Map.Entry<Long, Integer> entry : new TreeMap<>(weights).entrySet()) {
            long numerator = amount * entry.getValue();
            long share = numerator / totalWeight;
            shares.put(entry.getKey(), share);
            remainders.add(Map.entry(entry.getKey(), numerator % totalWeight));
            allocated += share;
        }
        remainders.sort(Map.Entry.<Long, Long>comparingByValue().reversed());
        for (int i = 0; i < amount - allocated; i++) {
            shares.merge(remainders.get(i).getKey(), 1L, Long::sum);
        }
        Map<Long, BigDecimal> result = new LinkedHashMap<>();
        shares.forEach((key, value) -> result.put(key, BigDecimal.valueOf(value).setScale(2)));
        return result;
    }
}
