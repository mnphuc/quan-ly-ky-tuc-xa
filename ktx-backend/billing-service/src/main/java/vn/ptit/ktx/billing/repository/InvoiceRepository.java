package vn.ptit.ktx.billing.repository;

import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.ptit.ktx.billing.entity.Invoice;
import vn.ptit.ktx.billing.entity.InvoiceStatus;

public interface InvoiceRepository extends JpaRepository<Invoice, Long>, JpaSpecificationExecutor<Invoice> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Invoice i where i.id = :id")
    Optional<Invoice> lock(Long id);

    boolean existsByContractIdAndMonthAndYear(Long contractId, Integer month, Integer year);

    boolean existsByRoomIdAndMonthAndYear(Long roomId, Integer month, Integer year);

    @Modifying
    @Query("update Invoice i set i.status = :to, i.updatedAt = :now "
            + "where i.status = :from and i.dueDate < :today")
    int transitionOverdue(
            @Param("from") InvoiceStatus from,
            @Param("to") InvoiceStatus to,
            @Param("today") LocalDate today,
            @Param("now") LocalDateTime now);
}
