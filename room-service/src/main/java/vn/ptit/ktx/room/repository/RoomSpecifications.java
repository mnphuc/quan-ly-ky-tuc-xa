package vn.ptit.ktx.room.repository;

import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import vn.ptit.ktx.room.entity.GenderRestriction;
import vn.ptit.ktx.room.entity.Room;
import vn.ptit.ktx.room.entity.RoomStatus;

public final class RoomSpecifications {

    private RoomSpecifications() {
    }

    public static Specification<Room> filter(Long buildingId, RoomStatus status, GenderRestriction gender) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (buildingId != null) {
                predicates.add(cb.equal(root.get("building").get("id"), buildingId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (gender != null && gender != GenderRestriction.ANY) {
                predicates.add(root.get("building").get("genderRestriction")
                        .in(gender, GenderRestriction.ANY));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
