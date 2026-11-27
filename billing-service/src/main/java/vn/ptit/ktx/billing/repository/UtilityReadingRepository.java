package vn.ptit.ktx.billing.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.ptit.ktx.billing.entity.UtilityReading;

public interface UtilityReadingRepository extends JpaRepository<UtilityReading, Long> {

    Optional<UtilityReading> findByRoomIdAndMonthAndYear(Long roomId, Integer month, Integer year);

    List<UtilityReading> findByRoomIdOrderByYearDescMonthDesc(Long roomId);
}
