package vn.ptit.ktx.contract.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.security.SecurityHeaders;
import vn.ptit.ktx.contract.entity.HousingApplication;
import vn.ptit.ktx.contract.service.HousingService;

@RestController
@RequestMapping("/api/contracts/applications")
@RequiredArgsConstructor
public class HousingController {
    private final HousingService housing;

    @GetMapping
    public ApiResponse<PageResponse<HousingApplication>> list(@RequestHeader(SecurityHeaders.USER_ID) Long user,
            @RequestHeader(SecurityHeaders.USER_ROLE) String role, @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page) {
        return ApiResponse.ok(housing.list(user, role, status, page));
    }

    @PostMapping
    public ApiResponse<HousingApplication> submit(@RequestHeader(SecurityHeaders.USER_ID) Long user,
            @RequestHeader(SecurityHeaders.USER_ROLE) String role, @Valid @RequestBody HousingService.Submit body) {
        requireStudent(role);
        return ApiResponse.ok(housing.submit(user, body));
    }

    @PutMapping("/{id}/cancel")
    public ApiResponse<HousingApplication> cancel(@RequestHeader(SecurityHeaders.USER_ID) Long user,
            @RequestHeader(SecurityHeaders.USER_ROLE) String role, @PathVariable Long id) {
        requireStudent(role);
        return ApiResponse.ok(housing.cancel(user, id));
    }

    @PutMapping("/{id}/review")
    public ApiResponse<HousingApplication> review(@RequestHeader(SecurityHeaders.USER_ID) Long user,
            @RequestHeader(SecurityHeaders.USER_ROLE) String role, @PathVariable Long id,
            @Valid @RequestBody HousingService.Review body) {
        return ApiResponse.ok(housing.review(user, role, id, body));
    }

    private void requireStudent(String role) {
        if (!SecurityHeaders.ROLE_STUDENT.equals(role)) {
            throw new BusinessException("Chỉ sinh viên có thể gửi hoặc rút đơn", HttpStatus.FORBIDDEN);
        }
    }
}
