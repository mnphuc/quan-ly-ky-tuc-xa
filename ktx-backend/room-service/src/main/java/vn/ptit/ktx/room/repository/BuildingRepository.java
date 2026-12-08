package vn.ptit.ktx.room.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.ptit.ktx.room.entity.Building;

public interface BuildingRepository extends JpaRepository<Building, Long> {

    boolean existsByCode(String code);

    boolean existsByCodeAndIdNot(String code, Long id);
}
