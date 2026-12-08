package vn.ptit.ktx.auth.mapper;

import org.springframework.stereotype.Component;
import vn.ptit.ktx.auth.dto.response.UserResponse;
import vn.ptit.ktx.auth.entity.User;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .enabled(user.isEnabled())
                .build();
    }
}
