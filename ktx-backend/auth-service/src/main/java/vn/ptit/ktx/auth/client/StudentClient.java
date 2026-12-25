package vn.ptit.ktx.auth.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import vn.ptit.ktx.auth.client.dto.StudentCreateRequest;
import vn.ptit.ktx.common.dto.ApiResponse;

@FeignClient(name = "student-service", path = "/api/students")
public interface StudentClient {

    @PostMapping("/internal/profile")
    ApiResponse<Object> create(@RequestBody StudentCreateRequest request);
}
