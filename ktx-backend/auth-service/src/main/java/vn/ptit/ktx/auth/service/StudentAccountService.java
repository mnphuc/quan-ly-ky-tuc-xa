package vn.ptit.ktx.auth.service;

import java.util.List;
import vn.ptit.ktx.auth.dto.request.StudentAccountRequest;
import vn.ptit.ktx.auth.dto.response.StudentAccountResult;

public interface StudentAccountService {

    List<StudentAccountResult> createAccounts(List<StudentAccountRequest> requests);

    void deleteAccount(Long userId);
}
