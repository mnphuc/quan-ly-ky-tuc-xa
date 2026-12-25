package vn.ptit.ktx.student.client;

import feign.FeignException;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.student.client.dto.StudentAccountBatchRequest;
import vn.ptit.ktx.student.client.dto.StudentAccountRequest;
import vn.ptit.ktx.student.client.dto.StudentAccountResult;

@Slf4j
@Component
@RequiredArgsConstructor
public class AuthGateway {

    private static final int CHUNK_SIZE = 100;
    private static final String CHUNK_FAILED = "Không tạo được tài khoản, vui lòng thử lại";

    private final AuthClient authClient;

    public StudentAccountResult createAccount(StudentAccountRequest request) {
        try {
            return call(List.of(request)).getFirst();
        } catch (FeignException.BadRequest e) {
            throw new BusinessException("Invalid student account data", HttpStatus.BAD_REQUEST);
        } catch (FeignException e) {
            throw new BusinessException("Auth service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    public void syncAccount(Long id, StudentAccountRequest request) {
        try {
            authClient.updateStudentAccount(id, request);
        } catch (FeignException.Conflict e) {
            throw new BusinessException("Email đã thuộc tài khoản khác", HttpStatus.CONFLICT);
        } catch (FeignException e) {
            throw new BusinessException("Không thể đồng bộ tài khoản sinh viên", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    public void deleteAccount(Long userId) {
        try {
            authClient.deleteStudentAccount(userId);
        } catch (FeignException e) {
            throw new BusinessException("Auth service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    public List<StudentAccountResult> createAccounts(List<StudentAccountRequest> requests) {
        List<StudentAccountResult> results = new ArrayList<>(requests.size());
        for (int from = 0; from < requests.size(); from += CHUNK_SIZE) {
            List<StudentAccountRequest> chunk = requests.subList(from, Math.min(from + CHUNK_SIZE, requests.size()));
            try {
                results.addAll(call(chunk));
            } catch (FeignException | BusinessException e) {
                log.warn("Could not create student accounts for chunk starting at {}: {}", from, e.getMessage());
                chunk.forEach(r -> results.add(new StudentAccountResult(r.studentCode(), null, CHUNK_FAILED)));
            }
        }
        return results;
    }

    private List<StudentAccountResult> call(List<StudentAccountRequest> chunk) {
        List<StudentAccountResult> data =
                authClient.createStudentAccounts(new StudentAccountBatchRequest(chunk)).getData();
        if (data == null || data.size() != chunk.size()) {
            throw new BusinessException("Unexpected response from auth service", HttpStatus.BAD_GATEWAY);
        }
        return data;
    }
}
