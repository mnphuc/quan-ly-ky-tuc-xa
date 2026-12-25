package vn.ptit.ktx.common.security;

public record JwtClaims(Long userId, String username, String role, long sessionVersion) {
}
