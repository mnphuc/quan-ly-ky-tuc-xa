package vn.ptit.ktx.contract.state;

import java.util.EnumMap;
import java.util.Map;
import vn.ptit.ktx.contract.entity.ContractStatus;

public final class ContractStateFactory {

    private static final Map<ContractStatus, ContractState> STATES = new EnumMap<>(ContractStatus.class);

    static {
        STATES.put(ContractStatus.PENDING, new PendingState());
        STATES.put(ContractStatus.ACTIVE, new ActiveState());
        STATES.put(ContractStatus.TERMINATED, new TerminatedState());
        STATES.put(ContractStatus.EXPIRED, new ExpiredState());
    }

    private ContractStateFactory() {
    }

    public static ContractState of(ContractStatus status) {
        return STATES.get(status);
    }
}
