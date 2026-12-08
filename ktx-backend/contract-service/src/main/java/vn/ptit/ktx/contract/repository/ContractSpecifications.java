package vn.ptit.ktx.contract.repository;

import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import vn.ptit.ktx.contract.entity.Contract;
import vn.ptit.ktx.contract.entity.ContractStatus;

public final class ContractSpecifications {

    private ContractSpecifications() {
    }

    public static Specification<Contract> filter(Long studentId, Long roomId, ContractStatus status) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (studentId != null) {
                predicates.add(cb.equal(root.get("studentId"), studentId));
            }
            if (roomId != null) {
                predicates.add(cb.equal(root.get("roomId"), roomId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
