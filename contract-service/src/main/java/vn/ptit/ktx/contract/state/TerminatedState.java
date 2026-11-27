package vn.ptit.ktx.contract.state;

import vn.ptit.ktx.contract.entity.ContractStatus;

class TerminatedState extends AbstractContractState {

    @Override
    public ContractStatus status() {
        return ContractStatus.TERMINATED;
    }
}
