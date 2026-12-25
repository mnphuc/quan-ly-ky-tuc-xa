package vn.ptit.ktx.auth.repository;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.ptit.ktx.auth.entity.Role;
import vn.ptit.ktx.auth.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByIdAndRoleAndEnabledTrueAndSessionVersion(Long id, Role role, long sessionVersion);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id in :ids order by u.id")
    List<User> lockAccounts(@Param("ids") Collection<Long> ids);

    @Query("""
            select u from User u where (:role is null or u.role = :role)
            and (:enabled is null or u.enabled = :enabled)
            and (locate(lower(:keyword), lower(u.username)) > 0
              or locate(lower(:keyword), lower(u.fullName)) > 0
              or locate(lower(:keyword), lower(u.email)) > 0)
            order by u.id desc
            """)
    Page<User> search(@Param("keyword") String keyword, @Param("role") Role role,
            @Param("enabled") Boolean enabled, Pageable pageable);

    @Query("select u.id from User u where u.username = :username")
    Optional<Long> findIdByUsername(@Param("username") String username);

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    @Query("select u.username from User u where u.username in :usernames")
    List<String> findExistingUsernames(@Param("usernames") Collection<String> usernames);

    @Query("select lower(u.email) from User u where lower(u.email) in :emails")
    List<String> findExistingEmails(@Param("emails") Collection<String> emails);
}
