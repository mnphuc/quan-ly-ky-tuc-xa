package vn.ptit.ktx.auth.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PostMapping;
import vn.ptit.ktx.auth.entity.Role;
import vn.ptit.ktx.auth.repository.UserRepository;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.ptit.ktx.auth.dto.request.LoginRequest;
import vn.ptit.ktx.auth.dto.request.RegisterRequest;
import vn.ptit.ktx.auth.dto.response.AuthResponse;
import vn.ptit.ktx.auth.dto.response.UserResponse;
import vn.ptit.ktx.auth.service.AuthService;
import vn.ptit.ktx.common.dto.ApiResponse;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserRepository users;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserResponse>> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(authService.register(request)));
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok("Login successful", authService.login(request));
    }

    @GetMapping("/internal/session/{id}")
    public boolean session(@PathVariable Long id,
            @RequestParam long version,
            @RequestParam Role role) {
        return users.existsByIdAndRoleAndEnabledTrueAndSessionVersion(id, role, version);
    }

    @GetMapping("/me")
    public ApiResponse<UserResponse> me(@RequestHeader("X-User-Id") Long userId) {
        return ApiResponse.ok(authService.getCurrentUser(userId));
    }
}
