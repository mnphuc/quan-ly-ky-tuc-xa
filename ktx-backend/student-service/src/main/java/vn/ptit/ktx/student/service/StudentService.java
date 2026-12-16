package vn.ptit.ktx.student.service;

import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Pageable;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.student.dto.request.StudentRequest;
import vn.ptit.ktx.student.dto.request.StudentUpdateRequest;
import vn.ptit.ktx.student.dto.response.StudentResponse;

public interface StudentService {

    StudentResponse create(StudentRequest request);

    StudentResponse update(Long id, StudentUpdateRequest request);

    StudentResponse getById(Long id);

    StudentResponse getByUserId(Long userId);

    List<StudentResponse> getByIds(Collection<Long> ids);

    PageResponse<StudentResponse> search(String keyword, String faculty, Pageable pageable);

    void delete(Long id);
}
