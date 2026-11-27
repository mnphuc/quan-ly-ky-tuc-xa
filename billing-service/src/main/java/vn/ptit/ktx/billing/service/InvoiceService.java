package vn.ptit.ktx.billing.service;

import org.springframework.data.domain.Pageable;
import vn.ptit.ktx.billing.dto.request.GenerateInvoiceRequest;
import vn.ptit.ktx.billing.dto.response.InvoiceResponse;
import vn.ptit.ktx.billing.entity.InvoiceStatus;
import vn.ptit.ktx.common.dto.PageResponse;

public interface InvoiceService {

    InvoiceResponse generate(GenerateInvoiceRequest request);

    InvoiceResponse getById(Long userId, String role, Long id);

    PageResponse<InvoiceResponse> list(
            Long userId, String role, Long contractId, Long studentId, Long roomId, InvoiceStatus status, Integer month, Integer year,
            Pageable pageable);

    InvoiceResponse pay(Long userId, String role, Long id);

    int markOverdueInvoices();
}
