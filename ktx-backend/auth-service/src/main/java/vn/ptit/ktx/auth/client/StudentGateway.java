package vn.ptit.ktx.auth.client;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.auth.client.dto.StudentCreateRequest;
import vn.ptit.ktx.common.exception.BusinessException;

@Component
@RequiredArgsConstructor
public class StudentGateway {

    private final StudentClient studentClient;

    public void createProfile(StudentCreateRequest request) {
        try {
            studentClient.create(request);
        } catch (FeignException.Conflict e) {
            throw new BusinessException("Student code already exists", HttpStatus.CONFLICT);
        } catch (FeignException.BadRequest e) {
            throw new BusinessException("Invalid student profile", HttpStatus.BAD_REQUEST);
        } catch (FeignException e) {
            throw new BusinessException("Student service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
}
