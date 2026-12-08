package vn.ptit.ktx.contract;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@EnableFeignClients(basePackages = "vn.ptit.ktx.contract.client")
@SpringBootApplication(scanBasePackages = {"vn.ptit.ktx.contract", "vn.ptit.ktx.common.exception"})
public class ContractServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(ContractServiceApplication.class, args);
    }
}
