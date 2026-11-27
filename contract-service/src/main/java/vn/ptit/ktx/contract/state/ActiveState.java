package vn.ptit.ktx.contract.state;

import vn.ptit.ktx.contract.entity.ContractStatus;

class ActiveState extends AbstractContractState {

    @Override
    public ContractStatus status() {
        return ContractStatus.ACTIVE;
    }

    @Override
    public ContractStatus terminate() {
        return ContractStatus.TERMINATED;
    }

    @Override
    public ContractStatus expire() {
        return ContractStatus.EXPIRED;
    }

    @Override
    public boolean holdsRoomSlot() {
        return true;
    }
}
