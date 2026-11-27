package vn.ptit.ktx.billing;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.scheduling.annotation.EnableScheduling;
import vn.ptit.ktx.billing.config.BillingProperties;

@EnableScheduling
@EnableFeignClients(basePackages = "vn.ptit.ktx.billing.client")
@EnableConfigurationProperties(BillingProperties.class)
@SpringBootApplication(scanBasePackages = {"vn.ptit.ktx.billing", "vn.ptit.ktx.common.exception"})
public class BillingServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(BillingServiceApplication.class, args);
    }
}
