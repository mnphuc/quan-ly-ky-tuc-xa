package vn.ptit.ktx.contract.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "billing-service", path = "/api/invoices/internal")
public interface BillingClient {
    @GetMapping("/closed")
    boolean closed(@RequestParam("roomId") Long roomId, @RequestParam("first") int first, @RequestParam("last") int last);
}
