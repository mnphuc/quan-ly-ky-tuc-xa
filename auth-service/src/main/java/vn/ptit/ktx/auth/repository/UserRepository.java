package vn.ptit.ktx.auth.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.ptit.ktx.auth.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    @Query("select u.username from User u where u.username in :usernames")
    List<String> findExistingUsernames(@Param("usernames") Collection<String> usernames);

    @Query("select lower(u.email) from User u where lower(u.email) in :emails")
    List<String> findExistingEmails(@Param("emails") Collection<String> emails);
}
