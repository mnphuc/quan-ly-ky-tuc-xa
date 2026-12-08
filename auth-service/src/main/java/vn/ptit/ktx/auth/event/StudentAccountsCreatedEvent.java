package vn.ptit.ktx.auth.event;

import java.util.List;

public record StudentAccountsCreatedEvent(List<Credential> credentials) {

    public record Credential(String email, String fullName, String username, String rawPassword) {

        @Override
        public String toString() {
            return "Credential[email=" + email + ", username=" + username + "]";
        }
    }
}
