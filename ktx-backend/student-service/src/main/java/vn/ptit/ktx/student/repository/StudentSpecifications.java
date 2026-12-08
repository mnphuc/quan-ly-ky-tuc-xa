package vn.ptit.ktx.student.repository;

import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;
import vn.ptit.ktx.student.entity.Student;

public final class StudentSpecifications {

    private StudentSpecifications() {
    }

    public static Specification<Student> search(String keyword, String faculty) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (StringUtils.hasText(keyword)) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("fullName")), pattern),
                        cb.like(cb.lower(root.get("studentCode")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern)));
            }
            if (StringUtils.hasText(faculty)) {
                predicates.add(cb.equal(cb.lower(root.get("faculty")), faculty.trim().toLowerCase()));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
