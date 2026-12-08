package vn.ptit.ktx.student.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import vn.ptit.ktx.common.dto.ApiResponse;

@FeignClient(name = "contract-service", path = "/api/contracts/internal")
public interface ContractClient {

    @GetMapping("/students/{studentId}/has-open")
    ApiResponse<Boolean> hasOpenContract(@PathVariable("studentId") Long studentId);
}
