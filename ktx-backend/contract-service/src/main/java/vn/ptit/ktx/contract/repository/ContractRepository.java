package vn.ptit.ktx.contract.repository;

import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import vn.ptit.ktx.contract.entity.Contract;
import vn.ptit.ktx.contract.entity.ContractStatus;

public interface ContractRepository extends JpaRepository<Contract, Long>, JpaSpecificationExecutor<Contract> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Contract c where c.id = :id")
    Optional<Contract> lock(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Contract> findFirstByStudentIdAndStatusIn(Long studentId, Collection<ContractStatus> statuses);

    boolean existsByStudentIdAndStatusIn(Long studentId, Collection<ContractStatus> statuses);

    List<Contract> findByRoomIdAndStatusInAndStartDateLessThanEqualOrderByIdAsc(
            Long roomId, Collection<ContractStatus> statuses, LocalDate periodEnd);

    List<Contract> findByStatusAndEndDateBefore(ContractStatus status, LocalDate date);
}
