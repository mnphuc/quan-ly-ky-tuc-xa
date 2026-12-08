package vn.ptit.ktx.contract.controller;

import java.nio.charset.StandardCharsets;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.security.SecurityHeaders;
import vn.ptit.ktx.contract.dto.response.ContractResponse;
import vn.ptit.ktx.contract.dto.response.SignedDocument;
import vn.ptit.ktx.contract.service.ContractDocumentService;

@RestController
@RequestMapping("/api/contracts/{id}/signed-document")
@RequiredArgsConstructor
public class ContractDocumentController {

    private final ContractDocumentService documentService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ContractResponse> upload(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        return ApiResponse.ok("Signed document uploaded", documentService.upload(id, file));
    }

    @GetMapping
    public ResponseEntity<byte[]> download(
            @RequestHeader(value = SecurityHeaders.USER_ID, required = false) Long userId,
            @RequestHeader(value = SecurityHeaders.USER_ROLE, required = false) String role,
            @PathVariable Long id) {
        SignedDocument document = documentService.download(userId, role, id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(document.fileName(), StandardCharsets.UTF_8)
                        .build()
                        .toString())
                .contentType(MediaType.parseMediaType(document.contentType()))
                .body(document.data());
    }

    @DeleteMapping
    public ApiResponse<ContractResponse> remove(@PathVariable Long id) {
        return ApiResponse.ok("Signed document removed", documentService.remove(id));
    }
}
