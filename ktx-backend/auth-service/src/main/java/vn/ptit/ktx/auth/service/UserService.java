package vn.ptit.ktx.auth.service;

import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.auth.dto.response.UserResponse;
import vn.ptit.ktx.auth.entity.Role;
import vn.ptit.ktx.auth.entity.User;
import vn.ptit.ktx.auth.mapper.UserMapper;
import vn.ptit.ktx.auth.repository.UserRepository;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository users;
    private final UserMapper mapper;
    private final PasswordEncoder encoder;

    public record CreateStaff(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{3,50}") String username,
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email @Size(max = 100) String email,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotNull Role role) {}

    public record ChangeAccess(Role role, Boolean enabled) {}

    private void requireAdmin(Long actor) {
        if (users.findById(actor).filter(u -> u.isEnabled() && u.getRole() == Role.ADMIN).isEmpty()) {
            throw new BusinessException("Chỉ quản trị viên được quản lý tài khoản", HttpStatus.FORBIDDEN);
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> list(Long actor, String keyword, Role role, Boolean enabled, Pageable page) {
        requireAdmin(actor);
        return PageResponse.from(users.search(keyword, role, enabled, page).map(mapper::toResponse));
    }

    @Transactional
    public UserResponse create(Long actor, CreateStaff request) {
        requireAdmin(actor);
        if (request.role() == Role.STUDENT) {
            throw new BusinessException("Tạo tài khoản sinh viên tại mục Sinh viên", HttpStatus.BAD_REQUEST);
        }
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new BusinessException("Mật khẩu vượt quá 72 byte", HttpStatus.BAD_REQUEST);
        }
        if (users.existsByUsername(request.username()) || users.existsByEmailIgnoreCase(request.email())) {
            throw new BusinessException("Tên đăng nhập hoặc email đã tồn tại", HttpStatus.CONFLICT);
        }
        User user = new User();
        user.setUsername(request.username());
        user.setFullName(request.fullName().strip());
        user.setEmail(request.email());
        user.setPassword(encoder.encode(request.password()));
        user.setRole(request.role());
        return mapper.toResponse(users.saveAndFlush(user));
    }

    @Transactional
    public UserResponse update(Long actor, Long id, ChangeAccess request) {
        if (actor.equals(id)) {
            throw new BusinessException("Không thể tự thay đổi quyền hoặc khóa tài khoản", HttpStatus.FORBIDDEN);
        }
        // Lock both in ID order so two admins cannot simultaneously revoke each other.
        List<User> accounts = users.lockAccounts(List.of(actor, id));
        requireAdmin(actor);
        User user = accounts.stream().filter(u -> id.equals(u.getId())).findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
        if (request.role() == null && request.enabled() == null) {
            throw new BusinessException("Thiếu thông tin cập nhật", HttpStatus.BAD_REQUEST);
        }
        if (request.role() != null && request.role() != user.getRole()) {
            if (user.getRole() == Role.STUDENT || request.role() == Role.STUDENT) {
                throw new BusinessException("Không thể chuyển đổi giữa sinh viên và nhân sự", HttpStatus.BAD_REQUEST);
            }
            user.setRole(request.role());
        }
        if (request.enabled() != null) {
            user.setEnabled(request.enabled());
        }
        return mapper.toResponse(user);
    }
}
