package vn.ptit.ktx.student.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import lombok.Data;
import vn.ptit.ktx.student.entity.Gender;

@Data
public class StudentUpdateRequest {

    private Long userId;

    @Pattern(regexp = "(?s).*[^\\s].*", message = "must not be blank")
    @Size(max = 30)
    private String studentCode;

    @Pattern(regexp = "(?s).*[^\\s].*", message = "must not be blank")
    @Size(max = 100)
    private String fullName;

    private Gender gender;

    @Past
    private LocalDate dateOfBirth;

    @Size(max = 20)
    private String phone;

    @Email
    @Size(max = 100)
    private String email;

    @Size(max = 100)
    private String faculty;

    @Size(max = 50)
    private String className;

    @Size(max = 150)
    private String hometown;
}
