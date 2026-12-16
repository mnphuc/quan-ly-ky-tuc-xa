package vn.ptit.ktx.common.security;

import feign.RequestInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.context.annotation.Bean;

@AutoConfiguration
@ConditionalOnClass(RequestInterceptor.class)
public class InternalSecretFeignAutoConfiguration {

    @Bean
    public RequestInterceptor internalSecretRequestInterceptor(@Value("${internal.secret}") String secret) {
        return template -> template.header(SecurityHeaders.INTERNAL_SECRET, secret);
    }
}
