package vn.ptit.ktx.billing.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import vn.ptit.ktx.billing.client.dto.ContractInfo;
import vn.ptit.ktx.common.dto.ApiResponse;

@FeignClient(name = "contract-service", path = "/api/contracts")
public interface ContractClient {

    @GetMapping("/{id}")
    ApiResponse<ContractInfo> getById(@PathVariable("id") Long id);
}
