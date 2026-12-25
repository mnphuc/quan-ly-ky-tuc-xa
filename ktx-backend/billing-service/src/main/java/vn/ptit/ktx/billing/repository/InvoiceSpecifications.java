package vn.ptit.ktx.billing.repository;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import vn.ptit.ktx.billing.entity.Invoice;
import vn.ptit.ktx.billing.entity.InvoiceStatus;

public final class InvoiceSpecifications {

    private InvoiceSpecifications() {
    }

    public static Specification<Invoice> filter(
            Long contractId, Long studentId, Long roomId, InvoiceStatus status, Integer month, Integer year,
            LocalDate today) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (contractId != null) {
                predicates.add(cb.equal(root.get("contractId"), contractId));
            }
            if (studentId != null) {
                predicates.add(cb.equal(root.get("studentId"), studentId));
            }
            if (roomId != null) {
                predicates.add(cb.equal(root.get("roomId"), roomId));
            }
            if (status == InvoiceStatus.UNPAID) {
                predicates.add(cb.equal(root.get("status"), InvoiceStatus.UNPAID));
                predicates.add(cb.greaterThanOrEqualTo(root.<LocalDate>get("dueDate"), today));
            } else if (status == InvoiceStatus.OVERDUE) {
                predicates.add(cb.or(
                        cb.equal(root.get("status"), InvoiceStatus.OVERDUE),
                        cb.and(cb.equal(root.get("status"), InvoiceStatus.UNPAID),
                                cb.lessThan(root.<LocalDate>get("dueDate"), today))));
            } else if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (month != null) {
                predicates.add(cb.equal(root.get("month"), month));
            }
            if (year != null) {
                predicates.add(cb.equal(root.get("year"), year));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
