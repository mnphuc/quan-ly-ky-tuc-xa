package vn.ptit.ktx.common.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;

@AutoConfiguration
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
public class InternalSecretFilterAutoConfiguration {

    @Bean
    public InternalSecretFilter internalSecretFilter(@Value("${internal.secret}") String secret) {
        return new InternalSecretFilter(secret);
    }
}
