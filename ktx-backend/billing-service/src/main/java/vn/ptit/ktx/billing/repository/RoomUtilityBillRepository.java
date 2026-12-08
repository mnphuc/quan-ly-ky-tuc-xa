package vn.ptit.ktx.billing.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.ptit.ktx.billing.entity.RoomUtilityBill;

public interface RoomUtilityBillRepository extends JpaRepository<RoomUtilityBill, Long> {

    Optional<RoomUtilityBill> findByRoomIdAndMonthAndYear(Long roomId, Integer month, Integer year);
}
