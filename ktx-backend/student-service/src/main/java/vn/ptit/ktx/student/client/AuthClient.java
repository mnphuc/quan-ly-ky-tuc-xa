package vn.ptit.ktx.student.client;

import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.student.client.dto.StudentAccountBatchRequest;
import vn.ptit.ktx.student.client.dto.StudentAccountRequest;
import vn.ptit.ktx.student.client.dto.StudentAccountResult;

@FeignClient(name = "auth-service", path = "/api/auth/internal")
public interface AuthClient {

    @PostMapping("/student-accounts")
    ApiResponse<List<StudentAccountResult>> createStudentAccounts(@RequestBody StudentAccountBatchRequest request);

    @PutMapping("/student-accounts/{userId}")
    ApiResponse<Void> updateStudentAccount(@PathVariable("userId") Long userId, @RequestBody StudentAccountRequest request);

    @DeleteMapping("/student-accounts/{userId}")
    ApiResponse<Void> deleteStudentAccount(@PathVariable("userId") Long userId);
}
