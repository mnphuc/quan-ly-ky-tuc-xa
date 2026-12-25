package vn.ptit.ktx.auth.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import vn.ptit.ktx.auth.dto.response.UserResponse;
import vn.ptit.ktx.auth.entity.Role;
import vn.ptit.ktx.auth.service.UserService;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.security.SecurityHeaders;

@RestController
@RequestMapping("/api/auth/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService users;

    @GetMapping
    public ApiResponse<PageResponse<UserResponse>> list(
            @RequestHeader(SecurityHeaders.USER_ID) Long actor,
            @RequestParam(defaultValue = "") @Size(max = 100) String keyword,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Boolean enabled,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(users.list(actor, keyword.strip(), role, enabled, PageRequest.of(page, size)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UserResponse> create(@RequestHeader(SecurityHeaders.USER_ID) Long actor,
            @Valid @RequestBody UserService.CreateStaff request) {
        return ApiResponse.created(users.create(actor, request));
    }

    @PatchMapping("/{id}")
    public ApiResponse<UserResponse> update(@RequestHeader(SecurityHeaders.USER_ID) Long actor,
            @PathVariable Long id, @Valid @RequestBody UserService.ChangeAccess request) {
        return ApiResponse.ok(users.update(actor, id, request));
    }
}
