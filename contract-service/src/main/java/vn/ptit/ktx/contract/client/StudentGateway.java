package vn.ptit.ktx.contract.client;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.contract.client.dto.StudentInfo;

@Component
@RequiredArgsConstructor
public class StudentGateway {

    private final StudentClient studentClient;

    public StudentInfo getStudent(Long studentId) {
        try {
            return studentClient.getById(studentId).getData();
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Student", studentId);
        } catch (FeignException e) {
            throw new BusinessException("Student service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
}
