package vn.ptit.ktx.auth.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank
    @Size(min = 3, max = 50)
    private String username;

    @NotBlank
    @Size(min = 6, max = 100)
    private String password;

    @NotBlank
    @Size(max = 100)
    private String fullName;

    @NotBlank
    @Email
    @Size(max = 100)
    private String email;

    @NotBlank
    @Size(max = 30)
    private String studentCode;

    @NotNull
    @Pattern(regexp = "MALE|FEMALE|OTHER")
    private String gender;

    @Past
    private LocalDate dateOfBirth;

    @Size(max = 20)
    private String phone;

    @Size(max = 100)
    private String faculty;

    @Size(max = 50)
    private String className;

    @Size(max = 150)
    private String hometown;
}
