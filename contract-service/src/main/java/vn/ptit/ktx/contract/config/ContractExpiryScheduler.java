package vn.ptit.ktx.contract.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.contract.service.ContractService;

@Slf4j
@Component
@RequiredArgsConstructor
public class ContractExpiryScheduler {

    private final ContractService contractService;

    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(cron = "0 5 * * * *")
    public void closeEndedContracts() {
        int expired = 0;
        int cancelled = 0;
        for (Long id : contractService.findEndedActiveContractIds()) {
            try {
                contractService.expire(id);
                expired++;
            } catch (RuntimeException e) {
                log.warn("Could not expire contract {}: {}", id, e.getMessage());
            }
        }
        for (Long id : contractService.findEndedPendingContractIds()) {
            try {
                contractService.terminate(id);
                cancelled++;
            } catch (RuntimeException e) {
                log.warn("Could not terminate pending contract {}: {}", id, e.getMessage());
            }
        }
        log.info("Expired {} active contracts and terminated {} pending contracts past their end date",
                expired, cancelled);
    }
}
