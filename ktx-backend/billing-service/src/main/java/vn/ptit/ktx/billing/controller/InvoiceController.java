package vn.ptit.ktx.billing.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.ptit.ktx.billing.dto.request.GenerateInvoiceRequest;
import vn.ptit.ktx.billing.dto.response.InvoiceResponse;
import vn.ptit.ktx.billing.dto.response.InvoiceSummary;
import vn.ptit.ktx.billing.entity.InvoiceStatus;
import vn.ptit.ktx.billing.repository.RoomUtilityBillRepository;
import vn.ptit.ktx.billing.service.InvoiceService;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.security.SecurityHeaders;

@RestController
@RequestMapping("/api/invoices")
@RequiredArgsConstructor
public class InvoiceController {

    private final InvoiceService invoiceService;

    private final RoomUtilityBillRepository bills;

    @GetMapping("/internal/closed")
    public boolean closed(@RequestParam Long roomId, @RequestParam int first, @RequestParam int last) {
        return bills.countClosed(roomId, first, last) > 0;
    }

    @PostMapping("/generate")
    public ResponseEntity<ApiResponse<InvoiceResponse>> generate(@Valid @RequestBody GenerateInvoiceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(invoiceService.generate(request)));
    }

    @GetMapping
    public ApiResponse<PageResponse<InvoiceResponse>> list(
            @RequestHeader(value = SecurityHeaders.USER_ID, required = false) Long userId,
            @RequestHeader(value = SecurityHeaders.USER_ROLE, required = false) String role,
            @RequestParam(required = false) Long contractId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) InvoiceStatus status,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PageRequest pageable = PageRequest.of(
                Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("id").descending());
        return ApiResponse.ok(invoiceService.list(userId, role, contractId, studentId, roomId, status, month, year, pageable));
    }

    @GetMapping("/summary")
    public ApiResponse<InvoiceSummary> summary(
            @RequestHeader(SecurityHeaders.USER_ID) Long userId,
            @RequestHeader(SecurityHeaders.USER_ROLE) String role) {
        return ApiResponse.ok(invoiceService.summary(userId, role));
    }

    @GetMapping("/{id}")
    public ApiResponse<InvoiceResponse> getById(
            @RequestHeader(value = SecurityHeaders.USER_ID, required = false) Long userId,
            @RequestHeader(value = SecurityHeaders.USER_ROLE, required = false) String role,
            @PathVariable Long id) {
        return ApiResponse.ok(invoiceService.getById(userId, role, id));
    }

    @PostMapping("/{id}/pay")
    public ApiResponse<InvoiceResponse> pay(@PathVariable Long id, @RequestHeader(SecurityHeaders.USER_ID) Long userId) {
        return ApiResponse.ok("Invoice paid", invoiceService.pay(id, userId));
    }
}
