package vn.ptit.ktx.auth.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.auth.client.StudentGateway;
import vn.ptit.ktx.auth.client.dto.StudentCreateRequest;
import vn.ptit.ktx.auth.dto.request.LoginRequest;
import vn.ptit.ktx.auth.dto.request.RegisterRequest;
import vn.ptit.ktx.auth.dto.response.AuthResponse;
import vn.ptit.ktx.auth.dto.response.UserResponse;
import vn.ptit.ktx.auth.entity.Role;
import vn.ptit.ktx.auth.entity.User;
import vn.ptit.ktx.auth.mapper.UserMapper;
import vn.ptit.ktx.auth.repository.UserRepository;
import vn.ptit.ktx.auth.service.AuthService;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.common.exception.UnauthorizedException;
import vn.ptit.ktx.common.security.JwtUtil;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final UserMapper userMapper;
    private final StudentGateway studentGateway;

    @Override
    @Transactional
    public UserResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BusinessException("Username already exists", HttpStatus.CONFLICT);
        }
        if (userRepository.existsByEmailIgnoreCase(request.getEmail())) {
            throw new BusinessException("Email already exists", HttpStatus.CONFLICT);
        }
        User user = new User();
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setRole(Role.STUDENT);
        user.setEnabled(true);
        User saved = userRepository.saveAndFlush(user);
        studentGateway.createProfile(StudentCreateRequest.builder()
                .userId(saved.getId())
                .studentCode(request.getStudentCode())
                .fullName(request.getFullName())
                .gender(request.getGender())
                .dateOfBirth(request.getDateOfBirth())
                .phone(request.getPhone())
                .email(request.getEmail())
                .faculty(request.getFaculty())
                .className(request.getClassName())
                .hometown(request.getHometown())
                .build());
        return userMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new UnauthorizedException("Invalid username or password"));
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new UnauthorizedException("Invalid username or password");
        }
        if (!user.isEnabled()) {
            throw new BusinessException("Account is disabled", HttpStatus.FORBIDDEN);
        }
        String token = jwtUtil.generateToken(user.getId(), user.getUsername(), user.getRole().name(), user.getSessionVersion());
        return AuthResponse.builder()
                .accessToken(token)
                .tokenType("Bearer")
                .expiresIn(jwtUtil.getExpirationMs() / 1000)
                .user(userMapper.toResponse(user))
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        return userRepository.findById(userId)
                .map(userMapper::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
    }
}
