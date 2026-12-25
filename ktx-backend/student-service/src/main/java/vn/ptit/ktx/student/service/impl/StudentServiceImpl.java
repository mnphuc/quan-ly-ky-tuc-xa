package vn.ptit.ktx.student.service.impl;

import java.util.Collection;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.student.client.AuthGateway;
import vn.ptit.ktx.student.client.ContractGateway;
import vn.ptit.ktx.student.client.dto.StudentAccountRequest;
import vn.ptit.ktx.student.client.dto.StudentAccountResult;
import vn.ptit.ktx.student.dto.request.StudentRequest;
import vn.ptit.ktx.student.dto.request.StudentUpdateRequest;
import vn.ptit.ktx.student.dto.response.StudentResponse;
import vn.ptit.ktx.student.entity.Student;
import vn.ptit.ktx.student.mapper.StudentMapper;
import vn.ptit.ktx.student.repository.StudentRepository;
import vn.ptit.ktx.student.repository.StudentSpecifications;
import vn.ptit.ktx.student.service.StudentService;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StudentServiceImpl implements StudentService {

    private static final int MAX_BATCH_SIZE = 200;

    private final StudentRepository studentRepository;
    private final StudentMapper studentMapper;
    private final AuthGateway authGateway;
    private final ContractGateway contractGateway;

    @Override
    @Transactional
    public StudentResponse create(StudentRequest request) {
        if (studentRepository.existsByStudentCode(request.getStudentCode().trim())) {
            throw new BusinessException("Student code already exists", HttpStatus.CONFLICT);
        }
        if (request.getUserId() != null && studentRepository.existsByUserId(request.getUserId())) {
            throw new BusinessException("User already has a student profile", HttpStatus.CONFLICT);
        }
        boolean needsAccount = request.getUserId() == null;
        if (needsAccount && (request.getEmail() == null || request.getEmail().isBlank())) {
            throw new BusinessException("Email is required to create the student account");
        }
        Student student = studentRepository.saveAndFlush(studentMapper.toEntity(request));
        if (needsAccount) {
            StudentAccountResult account = authGateway.createAccount(new StudentAccountRequest(
                    student.getStudentCode(), student.getFullName(), student.getEmail().trim()));
            if (account.error() != null) {
                throw new BusinessException(account.error(), HttpStatus.CONFLICT);
            }
            student.setUserId(account.userId());
        }
        return studentMapper.toResponse(student);
    }

    @Override
    @Transactional
    public StudentResponse update(Long id, StudentUpdateRequest request) {
        Student student = findOrThrow(id);
        if (request.getStudentCode() != null
                && studentRepository.existsByStudentCodeAndIdNot(request.getStudentCode().trim(), id)) {
            throw new BusinessException("Student code already exists", HttpStatus.CONFLICT);
        }
        if (request.getGender() != null && request.getGender() != student.getGender()
                && contractGateway.hasOpenContract(id)) {
            throw new BusinessException("Không thể đổi giới tính khi có hợp đồng hoặc đơn đang xử lý", HttpStatus.CONFLICT);
        }
        if (student.getUserId() != null && request.getStudentCode() != null
                && !student.getStudentCode().equals(request.getStudentCode().trim())) {
            throw new BusinessException("Không thể đổi mã sinh viên đã liên kết tài khoản", HttpStatus.CONFLICT);
        }
        boolean sync = student.getUserId() != null && (request.getFullName() != null || request.getEmail() != null);
        studentMapper.applyUpdate(student, request);
        studentRepository.saveAndFlush(student);
        if (sync) {
            if (student.getEmail() == null || student.getEmail().isBlank()) {
                throw new BusinessException("Tài khoản sinh viên cần có email");
            }
            authGateway.syncAccount(student.getUserId(), new StudentAccountRequest(
                    student.getStudentCode(), student.getFullName(), student.getEmail()));
        }
        return studentMapper.toResponse(student);
    }

    @Override
    public StudentResponse getById(Long id) {
        return studentMapper.toResponse(findOrThrow(id));
    }

    @Override
    public StudentResponse getByUserId(Long userId) {
        return studentRepository.findByUserId(userId)
                .map(studentMapper::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found for user id: " + userId));
    }

    @Override
    public List<StudentResponse> getByIds(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return studentRepository.findAllById(ids.stream().limit(MAX_BATCH_SIZE).toList()).stream()
                .map(studentMapper::toResponse)
                .toList();
    }

    @Override
    public PageResponse<StudentResponse> search(String keyword, String faculty, Pageable pageable) {
        return PageResponse.from(
                studentRepository.findAll(StudentSpecifications.search(keyword, faculty), pageable)
                        .map(studentMapper::toResponse));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Student student = findOrThrow(id);
        if (contractGateway.hasOpenContract(student.getId())) {
            throw new BusinessException(
                    "Student still has a pending or active contract; terminate it before deleting",
                    HttpStatus.CONFLICT);
        }
        studentRepository.delete(student);
        studentRepository.flush();
        if (student.getUserId() != null) {
            authGateway.deleteAccount(student.getUserId());
        }
    }

    private Student findOrThrow(Long id) {
        return studentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Student", id));
    }
}
