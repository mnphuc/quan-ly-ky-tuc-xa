package vn.ptit.ktx.student;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@EnableFeignClients(basePackages = "vn.ptit.ktx.student.client")
@SpringBootApplication(scanBasePackages = {"vn.ptit.ktx.student", "vn.ptit.ktx.common.exception"})
public class StudentServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(StudentServiceApplication.class, args);
    }
}
