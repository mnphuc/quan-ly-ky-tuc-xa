package vn.ptit.ktx.billing.client;

import feign.FeignException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.billing.client.dto.ContractInfo;
import vn.ptit.ktx.billing.client.dto.RoomOccupantInfo;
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

    public List<RoomOccupantInfo> findOccupants(Long roomId, int month, int year) {
        try {
            List<RoomOccupantInfo> occupants = contractClient.findOccupants(roomId, month, year).getData();
            return occupants == null ? List.of() : occupants;
        } catch (FeignException e) {
            throw new BusinessException("Contract service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
}
