package vn.ptit.ktx.contract.repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import vn.ptit.ktx.contract.entity.Contract;
import vn.ptit.ktx.contract.entity.ContractStatus;

public interface ContractRepository extends JpaRepository<Contract, Long>, JpaSpecificationExecutor<Contract> {

    boolean existsByStudentIdAndStatusIn(Long studentId, Collection<ContractStatus> statuses);

    List<Contract> findByRoomIdAndStatusInAndStartDateLessThanEqualOrderByIdAsc(
            Long roomId, Collection<ContractStatus> statuses, LocalDate periodEnd);

    List<Contract> findByStatusAndEndDateBefore(ContractStatus status, LocalDate date);
}
