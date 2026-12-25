package vn.ptit.ktx.contract.repository;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import vn.ptit.ktx.contract.entity.HousingApplication;

public interface HousingRepository extends JpaRepository<HousingApplication, Long> {
    @Query("""
            select a from HousingApplication a where (:student is null or a.studentId = :student)
            and (:status is null or a.status = :status)
            order by a.id desc
            """)
    Page<HousingApplication> search(Long student, String status, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from HousingApplication a where a.id = :id")
    Optional<HousingApplication> lock(Long id);

    boolean existsByStudentIdAndStatus(Long studentId, String status);
}
