package vn.ptit.ktx.auth.mail;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "account-mail")
public record AccountMailProperties(String from, String loginUrl) {
}
