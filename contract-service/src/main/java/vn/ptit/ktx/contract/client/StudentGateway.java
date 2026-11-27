package vn.ptit.ktx.contract.client;

import feign.FeignException;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.contract.client.dto.StudentInfo;

@Slf4j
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

    public StudentInfo getCurrentStudent(Long userId) {
        try {
            return studentClient.me(userId).getData();
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Student profile not found");
        } catch (FeignException e) {
            throw new BusinessException("Student service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    public Map<Long, StudentInfo> findByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        try {
            List<StudentInfo> students = studentClient.getByIds(List.copyOf(ids)).getData();
            if (students == null) {
                return Map.of();
            }
            return students.stream().collect(Collectors.toMap(StudentInfo::getId, Function.identity(), (a, b) -> a));
        } catch (FeignException e) {
            log.warn("Could not fetch student details for enrichment: {}", e.getMessage());
            return Map.of();
        }
    }
}
