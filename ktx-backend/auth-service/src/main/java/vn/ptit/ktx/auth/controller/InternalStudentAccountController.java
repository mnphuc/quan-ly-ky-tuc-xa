package vn.ptit.ktx.auth.controller;

import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.ptit.ktx.auth.dto.request.StudentAccountBatchRequest;
import vn.ptit.ktx.auth.dto.request.StudentAccountRequest;
import vn.ptit.ktx.auth.dto.response.StudentAccountResult;
import vn.ptit.ktx.auth.entity.Role;
import vn.ptit.ktx.auth.repository.UserRepository;
import vn.ptit.ktx.auth.service.StudentAccountService;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;

@RestController
@RequestMapping("/api/auth/internal/student-accounts")
@RequiredArgsConstructor
public class InternalStudentAccountController {

    private final StudentAccountService studentAccountService;

    @PostMapping
    public ApiResponse<List<StudentAccountResult>> create(@Valid @RequestBody StudentAccountBatchRequest request) {
        return ApiResponse.ok(studentAccountService.createAccounts(request.getAccounts()));
    }

    private final UserRepository users;

    @PutMapping("/{userId}")
    @Transactional
    public ApiResponse<Void> update(@PathVariable Long userId,
            @Valid @RequestBody StudentAccountRequest request) {
        var user = users.findById(userId).filter(u -> u.getRole() == Role.STUDENT)
                .orElseThrow(() -> new ResourceNotFoundException("Student account", userId));
        if (users.existsByEmailIgnoreCaseAndIdNot(request.getEmail(), userId)) {
            throw new BusinessException("Email already exists",
                    HttpStatus.CONFLICT);
        }
        user.setFullName(request.getFullName().strip());
        user.setEmail(request.getEmail().strip());
        return ApiResponse.ok("Updated", null);
    }

    @DeleteMapping("/{userId}")
    public ApiResponse<Void> delete(@PathVariable Long userId) {
        studentAccountService.deleteAccount(userId);
        return ApiResponse.ok("Student account deleted", null);
    }
}
