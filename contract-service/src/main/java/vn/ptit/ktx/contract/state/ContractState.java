package vn.ptit.ktx.contract.state;

import vn.ptit.ktx.contract.entity.ContractStatus;

public interface ContractState {

    ContractStatus status();

    ContractStatus approve();

    ContractStatus terminate();

    ContractStatus expire();

    boolean holdsRoomSlot();
}
