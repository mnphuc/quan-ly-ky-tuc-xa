package vn.ptit.ktx.auth.client.dto;

import java.time.LocalDate;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StudentCreateRequest {

    private Long userId;
    private String studentCode;
    private String fullName;
    private String gender;
    private LocalDate dateOfBirth;
    private String phone;
    private String email;
    private String faculty;
    private String className;
    private String hometown;
}
