package vn.ptit.ktx.billing.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.ptit.ktx.billing.entity.RoomUtilityBill;

public interface RoomUtilityBillRepository extends JpaRepository<RoomUtilityBill, Long> {

    @Query("""
            select count(b) from RoomUtilityBill b where b.roomId = :roomId
            and b.year * 100 + b.month between :first and :last
            """)
    long countClosed(Long roomId, int first, int last);

    Optional<RoomUtilityBill> findByRoomIdAndMonthAndYear(Long roomId, Integer month, Integer year);
}
