package vn.ptit.ktx.contract.service;

import org.springframework.data.domain.Pageable;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.contract.dto.request.ContractRequest;
import vn.ptit.ktx.contract.dto.response.ContractResponse;
import vn.ptit.ktx.contract.entity.ContractStatus;

public interface ContractService {

    ContractResponse create(ContractRequest request);

    ContractResponse getById(Long id);

    PageResponse<ContractResponse> list(Long studentId, Long roomId, ContractStatus status, Pageable pageable);

    ContractResponse approve(Long id);

    ContractResponse terminate(Long id);

    ContractResponse expire(Long id);
}
