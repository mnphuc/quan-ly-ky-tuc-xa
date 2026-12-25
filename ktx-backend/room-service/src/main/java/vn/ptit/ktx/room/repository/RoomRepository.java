package vn.ptit.ktx.room.repository;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.ptit.ktx.room.entity.Room;

public interface RoomRepository extends JpaRepository<Room, Long>, JpaSpecificationExecutor<Room> {

    boolean existsByBuildingId(Long buildingId);

    boolean existsByBuildingIdAndFloorGreaterThan(Long buildingId, Integer floor);

    boolean existsByBuildingIdAndCurrentOccupancyGreaterThan(Long buildingId, Integer occupancy);

    boolean existsByBuildingIdAndRoomNumber(Long buildingId, String roomNumber);

    boolean existsByBuildingIdAndRoomNumberAndIdNot(Long buildingId, String roomNumber, Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Room r join fetch r.building where r.id = :id")
    Optional<Room> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = "building")
    List<Room> findAllByIdIn(Collection<Long> ids);

    @Override
    @EntityGraph(attributePaths = "building")
    Optional<Room> findById(Long id);
}
