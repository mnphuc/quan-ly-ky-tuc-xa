package vn.ptit.ktx.billing.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.ptit.ktx.billing.entity.UtilityAllocation;

public interface UtilityAllocationRepository extends JpaRepository<UtilityAllocation, Long> {

    Optional<UtilityAllocation> findByRoomBillIdAndContractId(Long roomBillId, Long contractId);
}
