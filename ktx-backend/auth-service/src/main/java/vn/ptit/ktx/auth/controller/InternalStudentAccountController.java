package vn.ptit.ktx.auth.controller;

import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.ptit.ktx.auth.dto.request.StudentAccountBatchRequest;
import vn.ptit.ktx.auth.dto.response.StudentAccountResult;
import vn.ptit.ktx.auth.service.StudentAccountService;
import vn.ptit.ktx.common.dto.ApiResponse;

@RestController
@RequestMapping("/api/auth/internal/student-accounts")
@RequiredArgsConstructor
public class InternalStudentAccountController {

    private final StudentAccountService studentAccountService;

    @PostMapping
    public ApiResponse<List<StudentAccountResult>> create(@Valid @RequestBody StudentAccountBatchRequest request) {
        return ApiResponse.ok(studentAccountService.createAccounts(request.getAccounts()));
    }

    @DeleteMapping("/{userId}")
    public ApiResponse<Void> delete(@PathVariable Long userId) {
        studentAccountService.deleteAccount(userId);
        return ApiResponse.ok("Student account deleted", null);
    }
}
