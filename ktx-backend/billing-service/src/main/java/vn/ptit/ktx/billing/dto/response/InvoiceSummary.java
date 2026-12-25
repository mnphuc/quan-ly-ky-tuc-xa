package vn.ptit.ktx.billing.dto.response;

import java.math.BigDecimal;

public record InvoiceSummary(long outstandingCount, long overdueCount, BigDecimal outstandingAmount,
                             BigDecimal paidAmount) {
}
