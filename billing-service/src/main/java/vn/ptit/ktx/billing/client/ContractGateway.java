package vn.ptit.ktx.billing.client;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.billing.client.dto.ContractInfo;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;

@Component
@RequiredArgsConstructor
public class ContractGateway {

    private final ContractClient contractClient;

    public ContractInfo getContract(Long contractId) {
        try {
            return contractClient.getById(contractId).getData();
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Contract", contractId);
        } catch (FeignException e) {
            throw new BusinessException("Contract service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    public long countBillableInRoom(Long roomId, int month, int year) {
        try {
            Long count = contractClient.countBillableInRoom(roomId, month, year).getData();
            return count == null ? 0 : count;
        } catch (FeignException e) {
            throw new BusinessException("Contract service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
}
