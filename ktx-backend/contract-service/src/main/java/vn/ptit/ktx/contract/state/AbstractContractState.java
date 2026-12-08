package vn.ptit.ktx.contract.state;

import org.springframework.http.HttpStatus;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.contract.entity.ContractStatus;

abstract class AbstractContractState implements ContractState {

    @Override
    public ContractStatus approve() {
        throw reject("approve");
    }

    @Override
    public ContractStatus terminate() {
        throw reject("terminate");
    }

    @Override
    public ContractStatus expire() {
        throw reject("expire");
    }

    @Override
    public boolean holdsRoomSlot() {
        return false;
    }

    private BusinessException reject(String action) {
        return new BusinessException(
                "Cannot " + action + " a contract in status " + status(), HttpStatus.CONFLICT);
    }
}
