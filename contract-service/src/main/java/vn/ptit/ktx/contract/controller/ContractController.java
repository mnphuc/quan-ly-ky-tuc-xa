package vn.ptit.ktx.contract.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.security.SecurityHeaders;
import vn.ptit.ktx.contract.dto.request.ContractRequest;
import vn.ptit.ktx.contract.dto.response.ContractResponse;
import vn.ptit.ktx.contract.entity.ContractStatus;
import vn.ptit.ktx.contract.service.ContractService;

@RestController
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;

    @PostMapping
    public ResponseEntity<ApiResponse<ContractResponse>> create(@Valid @RequestBody ContractRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(contractService.create(request)));
    }

    @GetMapping
    public ApiResponse<PageResponse<ContractResponse>> list(
            @RequestHeader(value = SecurityHeaders.USER_ID, required = false) Long userId,
            @RequestHeader(value = SecurityHeaders.USER_ROLE, required = false) String role,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) ContractStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PageRequest pageable = PageRequest.of(
                Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("id").descending());
        return ApiResponse.ok(contractService.list(userId, role, studentId, roomId, status, pageable));
    }

    @GetMapping("/{id}")
    public ApiResponse<ContractResponse> getById(
            @RequestHeader(value = SecurityHeaders.USER_ID, required = false) Long userId,
            @RequestHeader(value = SecurityHeaders.USER_ROLE, required = false) String role,
            @PathVariable Long id) {
        return ApiResponse.ok(contractService.getById(userId, role, id));
    }

    @PutMapping("/{id}/approve")
    public ApiResponse<ContractResponse> approve(@PathVariable Long id) {
        return ApiResponse.ok("Contract approved", contractService.approve(id));
    }

    @PutMapping("/{id}/terminate")
    public ApiResponse<ContractResponse> terminate(@PathVariable Long id) {
        return ApiResponse.ok("Contract terminated", contractService.terminate(id));
    }

    @PutMapping("/{id}/expire")
    public ApiResponse<ContractResponse> expire(@PathVariable Long id) {
        return ApiResponse.ok("Contract expired", contractService.expire(id));
    }
}
