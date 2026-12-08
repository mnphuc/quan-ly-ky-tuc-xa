package vn.ptit.ktx.contract.service.impl;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.contract.dto.response.ContractResponse;
import vn.ptit.ktx.contract.dto.response.SignedDocument;
import vn.ptit.ktx.contract.entity.Contract;
import vn.ptit.ktx.contract.entity.ContractDocument;
import vn.ptit.ktx.contract.repository.ContractDocumentRepository;
import vn.ptit.ktx.contract.repository.ContractRepository;
import vn.ptit.ktx.contract.service.ContractDocumentService;
import vn.ptit.ktx.contract.service.ContractService;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ContractDocumentServiceImpl implements ContractDocumentService {

    private static final long MAX_SIZE = 10L * 1024 * 1024;

    private static final Map<String, String> CONTENT_TYPES = Map.of(
            "doc", "application/msword",
            "docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "pdf", "application/pdf");

    private final ContractRepository contractRepository;
    private final ContractDocumentRepository documentRepository;
    private final ContractService contractService;

    @Override
    @Transactional
    public ContractResponse upload(Long contractId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Vui lòng chọn file hợp đồng đã ký");
        }
        if (file.getSize() > MAX_SIZE) {
            throw new BusinessException("File không được vượt quá 10MB");
        }
        String fileName = sanitizeFileName(file.getOriginalFilename());
        String contentType = CONTENT_TYPES.get(extensionOf(fileName));
        if (contentType == null) {
            throw new BusinessException("Chỉ hỗ trợ file Word (.doc, .docx) hoặc PDF");
        }
        Contract contract = findOrThrow(contractId);

        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw new BusinessException("Không đọc được file tải lên");
        }

        ContractDocument document = documentRepository.findById(contractId).orElseGet(ContractDocument::new);
        document.setContractId(contractId);
        document.setContentType(contentType);
        document.setData(data);
        documentRepository.save(document);

        contract.setSignedFileName(fileName);
        contract.setSignedFileSize((long) data.length);
        contract.setSignedUploadedAt(LocalDateTime.now());
        contractRepository.saveAndFlush(contract);
        return contractService.getById(null, null, contractId);
    }

    @Override
    public SignedDocument download(Long userId, String role, Long contractId) {
        ContractResponse contract = contractService.getById(userId, role, contractId);
        ContractDocument document = documentRepository.findById(contractId)
                .orElseThrow(() -> new BusinessException("Hợp đồng chưa có bản đã ký", HttpStatus.NOT_FOUND));
        String fileName = contract.getSignedFileName() != null
                ? contract.getSignedFileName()
                : contract.getContractCode();
        return new SignedDocument(fileName, document.getContentType(), document.getData());
    }

    @Override
    @Transactional
    public ContractResponse remove(Long contractId) {
        Contract contract = findOrThrow(contractId);
        documentRepository.findById(contractId).ifPresent(documentRepository::delete);
        contract.setSignedFileName(null);
        contract.setSignedFileSize(null);
        contract.setSignedUploadedAt(null);
        contractRepository.saveAndFlush(contract);
        return contractService.getById(null, null, contractId);
    }

    private Contract findOrThrow(Long id) {
        return contractRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Contract", id));
    }

    private static String sanitizeFileName(String original) {
        if (original == null || original.isBlank()) {
            return "";
        }
        String name = original.substring(Math.max(original.lastIndexOf('/'), original.lastIndexOf('\\')) + 1)
                .replaceAll("[\\p{Cntrl}<>:\"|?*]", "_")
                .strip();
        return name.length() > 255 ? name.substring(name.length() - 255) : name;
    }

    private static String extensionOf(String fileName) {
        int dot = fileName.lastIndexOf('.');
        return dot < 0 ? "" : fileName.substring(dot + 1).toLowerCase(Locale.ROOT);
    }
}
