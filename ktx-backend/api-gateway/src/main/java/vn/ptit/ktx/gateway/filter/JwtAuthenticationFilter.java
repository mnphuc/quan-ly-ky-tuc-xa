package vn.ptit.ktx.gateway.filter;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;
import vn.ptit.ktx.common.security.JwtClaims;
import vn.ptit.ktx.common.security.JwtUtil;
import vn.ptit.ktx.common.security.SecurityHeaders;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final List<String> PUBLIC_PATHS = List.of("/api/auth/login", "/api/auth/register", "/api/auth/reset-password");

    private final JwtUtil jwtUtil;
    private final WebClient.Builder authClient;
    private final RoleAccessPolicy accessPolicy;

    @Value("${internal.secret}")
    private String internalSecret;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();

        if (isPreflight(request) || isPublic(request.getPath().value())) {
            return chain.filter(exchange.mutate().request(stripIdentityHeaders(request)).build());
        }

        String authorization = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authorization == null || !authorization.startsWith(BEARER_PREFIX)) {
            return unauthorized(exchange, "Missing or malformed Authorization header");
        }

        JwtClaims claims;
        try {
            claims = jwtUtil.parse(authorization.substring(BEARER_PREFIX.length()));
        } catch (RuntimeException e) {
            return unauthorized(exchange, "Invalid or expired token");
        }

        if (!accessPolicy.isAllowed(claims.role(), request.getMethod(), request.getPath().value())) {
            return forbidden(exchange, "Access denied");
        }

        ServerHttpRequest authenticated = request.mutate()
                .headers(headers -> {
                    headers.remove(SecurityHeaders.USER_ID);
                    headers.remove(SecurityHeaders.USER_ROLE);
                    headers.remove(SecurityHeaders.INTERNAL_SECRET);
                    headers.add(SecurityHeaders.USER_ID, String.valueOf(claims.userId()));
                    headers.add(SecurityHeaders.USER_ROLE, claims.role());
                    headers.add(SecurityHeaders.INTERNAL_SECRET, internalSecret);
                })
                .build();
        return authClient.build().get()
                .uri("http://auth-service/api/auth/internal/session/{id}?version={version}&role={role}",
                        claims.userId(), claims.sessionVersion(), claims.role())
                .header(SecurityHeaders.INTERNAL_SECRET, internalSecret)
                .retrieve().bodyToMono(Boolean.class)
                .timeout(Duration.ofSeconds(4))
                .defaultIfEmpty(false)
                .onErrorResume(error -> reject(exchange, HttpStatus.SERVICE_UNAVAILABLE,
                        "Session validation unavailable").then(Mono.empty()))
                .flatMap(valid -> valid
                        ? chain.filter(exchange.mutate().request(authenticated).build())
                        : unauthorized(exchange, "Session revoked"));
    }

    @Override
    public int getOrder() {
        return -100;
    }

    private boolean isPreflight(ServerHttpRequest request) {
        HttpHeaders headers = request.getHeaders();
        return HttpMethod.OPTIONS.equals(request.getMethod())
                && headers.getOrigin() != null
                && headers.getAccessControlRequestMethod() != null;
    }

    private boolean isPublic(String path) {
        return PUBLIC_PATHS.contains(path);
    }

    private ServerHttpRequest stripIdentityHeaders(ServerHttpRequest request) {
        return request.mutate()
                .headers(headers -> {
                    headers.remove(SecurityHeaders.USER_ID);
                    headers.remove(SecurityHeaders.USER_ROLE);
                    headers.remove(SecurityHeaders.INTERNAL_SECRET);
                    headers.add(SecurityHeaders.INTERNAL_SECRET, internalSecret);
                })
                .build();
    }

    private Mono<Void> unauthorized(ServerWebExchange exchange, String message) {
        return reject(exchange, HttpStatus.UNAUTHORIZED, message);
    }

    private Mono<Void> forbidden(ServerWebExchange exchange, String message) {
        return reject(exchange, HttpStatus.FORBIDDEN, message);
    }

    private Mono<Void> reject(ServerWebExchange exchange, HttpStatus status, String message) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        String body = "{\"success\":false,\"message\":\"" + message + "\"}";
        DataBuffer buffer = response.bufferFactory().wrap(body.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }
}
