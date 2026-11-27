package vn.ptit.ktx.contract.state;

import vn.ptit.ktx.contract.entity.ContractStatus;

class PendingState extends AbstractContractState {

    @Override
    public ContractStatus status() {
        return ContractStatus.PENDING;
    }

    @Override
    public ContractStatus approve() {
        return ContractStatus.ACTIVE;
    }

    @Override
    public ContractStatus terminate() {
        return ContractStatus.TERMINATED;
    }

    @Override
    public boolean holdsRoomSlot() {
        return true;
    }
}
