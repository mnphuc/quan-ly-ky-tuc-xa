package vn.ptit.ktx.contract.repository;

import java.util.Collection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import vn.ptit.ktx.contract.entity.Contract;
import vn.ptit.ktx.contract.entity.ContractStatus;

public interface ContractRepository extends JpaRepository<Contract, Long>, JpaSpecificationExecutor<Contract> {

    boolean existsByStudentIdAndStatusIn(Long studentId, Collection<ContractStatus> statuses);
}
