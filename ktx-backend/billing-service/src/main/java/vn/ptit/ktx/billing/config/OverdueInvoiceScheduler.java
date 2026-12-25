package vn.ptit.ktx.billing.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.billing.service.InvoiceService;

@Slf4j
@Component
@RequiredArgsConstructor
public class OverdueInvoiceScheduler {

    private final InvoiceService invoiceService;

    @Scheduled(cron = "0 0 1 * * *", zone = BillingProperties.TIME_ZONE)
    public void markOverdue() {
        int updated = invoiceService.markOverdueInvoices();
        log.info("Marked {} invoices as overdue", updated);
    }
}
