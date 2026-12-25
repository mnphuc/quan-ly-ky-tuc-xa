package vn.ptit.ktx.billing.repository;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import vn.ptit.ktx.billing.entity.UtilityReading;

public interface UtilityReadingRepository extends JpaRepository<UtilityReading, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select r from UtilityReading r where r.roomId = :roomId and r.month = :month and r.year = :year
            """)
    Optional<UtilityReading> lockPeriod(Long roomId, Integer month, Integer year);

    Optional<UtilityReading> findByRoomIdAndMonthAndYear(Long roomId, Integer month, Integer year);

    List<UtilityReading> findByRoomIdOrderByYearDescMonthDesc(Long roomId);
}
