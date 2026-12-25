package vn.ptit.ktx.auth.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import vn.ptit.ktx.auth.entity.Role;
import vn.ptit.ktx.auth.entity.User;
import vn.ptit.ktx.auth.repository.UserRepository;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.security.SecurityHeaders;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Transactional
public class PasswordController {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JdbcTemplate jdbc;

    public record Change(@NotBlank @Size(max = 72) String currentPassword,
                         @NotBlank @Size(min = 8, max = 72) String password) {}
    public record Reset(@NotBlank @Size(max = 50) String username, @NotBlank @Size(max = 64) String code,
                        @NotBlank @Size(min = 8, max = 72) String password) {}

    @PutMapping("/password")
    public ApiResponse<Void> change(@RequestHeader(SecurityHeaders.USER_ID) Long id, @Valid @RequestBody Change body) {
        User user = users.lockAccounts(List.of(id)).stream().filter(User::isEnabled).findFirst()
                .orElseThrow(() -> new BusinessException("Tài khoản không khả dụng"));
        if (!encoder.matches(body.currentPassword(), user.getPassword())) {
            throw new BusinessException("Mật khẩu hiện tại không đúng");
        }
        return replace(user, body.password());
    }

    @PostMapping("/users/{id}/recovery")
    public ApiResponse<String> issue(@RequestHeader(SecurityHeaders.USER_ID) Long actor, @PathVariable Long id) {
        var accounts = users.lockAccounts(List.of(actor, id));
        if (actor.equals(id) || accounts.stream().noneMatch(u ->
                actor.equals(u.getId()) && u.isEnabled() && u.getRole() == Role.ADMIN)) {
            throw new BusinessException("Không thể cấp mã cho tài khoản này", HttpStatus.FORBIDDEN);
        }
        User target = accounts.stream().filter(u -> id.equals(u.getId()) && u.isEnabled()).findFirst()
                .orElseThrow(() -> new BusinessException("Tài khoản không khả dụng"));
        String code = UUID.randomUUID().toString().replace("-", "").substring(0, 20);
        jdbc.update("""
                INSERT INTO password_recovery(user_id, code_hash, session_version, expires_at)
                VALUES (?, ?, ?, now() + interval '15 minutes')
                ON CONFLICT (user_id) DO UPDATE SET code_hash = excluded.code_hash,
                  session_version = excluded.session_version, expires_at = excluded.expires_at
                """, id, encoder.encode(code), target.getSessionVersion());
        return ApiResponse.ok(code);
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> reset(@Valid @RequestBody Reset body) {
        var invalid = new BusinessException("Mã không hợp lệ hoặc đã hết hạn");
        Long id = users.findIdByUsername(body.username().strip()).orElseThrow(() -> invalid);
        User user = users.lockAccounts(List.of(id)).stream().filter(User::isEnabled).findFirst().orElseThrow(() -> invalid);
        var hashes = jdbc.queryForList("""
                SELECT code_hash FROM password_recovery WHERE user_id = ? AND session_version = ?
                AND expires_at > now() FOR UPDATE
                """, String.class, user.getId(), user.getSessionVersion());
        if (hashes.isEmpty() || !encoder.matches(body.code().strip(), hashes.getFirst())) throw invalid;
        return replace(user, body.password());
    }

    private ApiResponse<Void> replace(User user, String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) throw new BusinessException("Mật khẩu vượt quá 72 byte");
        if (encoder.matches(password, user.getPassword())) throw new BusinessException("Mật khẩu mới trùng mật khẩu cũ");
        user.setPassword(encoder.encode(password));
        jdbc.update("DELETE FROM password_recovery WHERE user_id = ?", user.getId());
        return ApiResponse.ok("Đã cập nhật mật khẩu", null);
    }
}
