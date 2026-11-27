package vn.ptit.ktx.contract.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.contract.client.dto.StudentInfo;

@FeignClient(name = "student-service", path = "/api/students")
public interface StudentClient {

    @GetMapping("/{id}")
    ApiResponse<StudentInfo> getById(@PathVariable("id") Long id);
}
