package vn.ptit.ktx.auth.service;

import vn.ptit.ktx.auth.dto.request.LoginRequest;
import vn.ptit.ktx.auth.dto.request.RegisterRequest;
import vn.ptit.ktx.auth.dto.response.AuthResponse;
import vn.ptit.ktx.auth.dto.response.UserResponse;

public interface AuthService {

    UserResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    UserResponse getCurrentUser(Long userId);
}
