package vn.ptit.ktx.contract.client;

import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.security.SecurityHeaders;
import vn.ptit.ktx.contract.client.dto.StudentInfo;

@FeignClient(name = "student-service", path = "/api/students")
public interface StudentClient {

    @GetMapping("/{id}")
    ApiResponse<StudentInfo> getById(@PathVariable("id") Long id);

    @GetMapping("/me")
    ApiResponse<StudentInfo> me(@RequestHeader(SecurityHeaders.USER_ID) Long userId);

    @GetMapping("/batch")
    ApiResponse<List<StudentInfo>> getByIds(@RequestParam("ids") List<Long> ids);
}
