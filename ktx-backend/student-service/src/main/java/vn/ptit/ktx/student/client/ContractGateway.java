package vn.ptit.ktx.student.client;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.common.exception.BusinessException;

@Component
@RequiredArgsConstructor
public class ContractGateway {

    private final ContractClient contractClient;

    public boolean hasOpenContract(Long studentId) {
        Boolean open;
        try {
            open = contractClient.hasOpenContract(studentId).getData();
        } catch (FeignException e) {
            throw new BusinessException("Contract service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
        if (open == null) {
            throw new BusinessException("Contract service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
        return open;
    }
}
