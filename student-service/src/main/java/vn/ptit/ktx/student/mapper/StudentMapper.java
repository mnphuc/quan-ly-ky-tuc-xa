package vn.ptit.ktx.student.mapper;

import org.springframework.stereotype.Component;
import vn.ptit.ktx.student.dto.request.StudentRequest;
import vn.ptit.ktx.student.dto.response.StudentResponse;
import vn.ptit.ktx.student.entity.Student;

@Component
public class StudentMapper {

    public Student toEntity(StudentRequest request) {
        Student student = new Student();
        student.setUserId(request.getUserId());
        apply(student, request);
        return student;
    }

    public void apply(Student student, StudentRequest request) {
        if (request.getUserId() != null) {
            student.setUserId(request.getUserId());
        }
        student.setStudentCode(request.getStudentCode().trim());
        student.setFullName(request.getFullName().trim());
        student.setGender(request.getGender());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setPhone(request.getPhone());
        student.setEmail(request.getEmail());
        student.setFaculty(request.getFaculty());
        student.setClassName(request.getClassName());
        student.setHometown(request.getHometown());
    }

    public StudentResponse toResponse(Student student) {
        return StudentResponse.builder()
                .id(student.getId())
                .userId(student.getUserId())
                .studentCode(student.getStudentCode())
                .fullName(student.getFullName())
                .gender(student.getGender().name())
                .dateOfBirth(student.getDateOfBirth())
                .phone(student.getPhone())
                .email(student.getEmail())
                .faculty(student.getFaculty())
                .className(student.getClassName())
                .hometown(student.getHometown())
                .build();
    }
}
