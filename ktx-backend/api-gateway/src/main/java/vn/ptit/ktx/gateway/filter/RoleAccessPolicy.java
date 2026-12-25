package vn.ptit.ktx.gateway.filter;

import java.util.Arrays;
import java.util.List;
import org.springframework.http.HttpMethod;
import org.springframework.http.server.PathContainer;
import org.springframework.stereotype.Component;
import org.springframework.web.util.pattern.PathPattern;
import org.springframework.web.util.pattern.PathPatternParser;
import vn.ptit.ktx.common.security.SecurityHeaders;

@Component
public class RoleAccessPolicy {

    private static final String ROLE_ADMIN = "ADMIN";
    private static final String ROLE_MANAGER = "MANAGER";

    private static final PathPatternParser PARSER = new PathPatternParser();

    private static final PathPattern USERS = PARSER.parse("/api/auth/users/**");
    private static final List<PathPattern> INTERNAL_ONLY = List.of(
            PARSER.parse("/api/rooms/*/occupancy/**"),
            PARSER.parse("/api/auth/internal/**"),
            PARSER.parse("/api/students/internal/**"),
            PARSER.parse("/api/invoices/internal/**"),
            PARSER.parse("/api/contracts/internal/**"));

    private static final List<Rule> STUDENT_ALLOWED = List.of(
            rule(HttpMethod.GET, "/api/auth/me"),
            rule(HttpMethod.PUT, "/api/auth/password"),
            rule(HttpMethod.GET, "/api/contracts/applications"),
            rule(HttpMethod.POST, "/api/contracts/applications"),
            rule(HttpMethod.PUT, "/api/contracts/applications/*/cancel"),
            rule(HttpMethod.GET, "/api/students/me"),
            rule(HttpMethod.GET, "/api/buildings/**"),
            rule(HttpMethod.GET, "/api/rooms/**"),
            rule(HttpMethod.GET, "/api/contracts"),
            rule(HttpMethod.GET, "/api/contracts/*"),
            rule(HttpMethod.GET, "/api/contracts/*/signed-document"),
            rule(HttpMethod.GET, "/api/invoices"),
            rule(HttpMethod.GET, "/api/invoices/*"));

    public boolean isAllowed(String role, HttpMethod method, String path) {
        PathContainer container = PathContainer.parsePath(path);
        if (isSuspicious(path) || INTERNAL_ONLY.stream().anyMatch(pattern -> pattern.matches(container))) {
            return false;
        }
        if (USERS.matches(container)) {
            return ROLE_ADMIN.equals(role);
        }
        if (ROLE_ADMIN.equals(role) || ROLE_MANAGER.equals(role)) {
            return true;
        }
        if (SecurityHeaders.ROLE_STUDENT.equals(role)) {
            return matchesAny(STUDENT_ALLOWED, method, container);
        }
        return false;
    }

    private static boolean isSuspicious(String path) {
        String lower = path.toLowerCase();
        return lower.contains("//") || lower.contains("%2e") || lower.contains("%2f") || lower.contains("%5c")
                || lower.contains("\\") || lower.contains(";")
                || Arrays.stream(lower.split("/")).anyMatch(s -> s.equals(".") || s.equals(".."));
    }

    private static boolean matchesAny(List<Rule> rules, HttpMethod method, PathContainer path) {
        return rules.stream().anyMatch(rule -> rule.method().equals(method) && rule.pattern().matches(path));
    }

    private static Rule rule(HttpMethod method, String pattern) {
        return new Rule(method, PARSER.parse(pattern));
    }

    private record Rule(HttpMethod method, PathPattern pattern) {
    }
}
