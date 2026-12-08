package vn.ptit.ktx.contract.service;

import org.springframework.web.multipart.MultipartFile;
import vn.ptit.ktx.contract.dto.response.ContractResponse;
import vn.ptit.ktx.contract.dto.response.SignedDocument;

public interface ContractDocumentService {

    ContractResponse upload(Long contractId, MultipartFile file);

    SignedDocument download(Long userId, String role, Long contractId);

    ContractResponse remove(Long contractId);
}
