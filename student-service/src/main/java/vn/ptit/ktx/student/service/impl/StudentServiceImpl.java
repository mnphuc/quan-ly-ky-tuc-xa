package vn.ptit.ktx.student.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.student.dto.request.StudentRequest;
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

    private final StudentRepository studentRepository;
    private final StudentMapper studentMapper;

    @Override
    @Transactional
    public StudentResponse create(StudentRequest request) {
        if (studentRepository.existsByStudentCode(request.getStudentCode().trim())) {
            throw new BusinessException("Student code already exists", HttpStatus.CONFLICT);
        }
        Student student = studentRepository.save(studentMapper.toEntity(request));
        return studentMapper.toResponse(student);
    }

    @Override
    @Transactional
    public StudentResponse update(Long id, StudentRequest request) {
        Student student = findOrThrow(id);
        if (studentRepository.existsByStudentCodeAndIdNot(request.getStudentCode().trim(), id)) {
            throw new BusinessException("Student code already exists", HttpStatus.CONFLICT);
        }
        studentMapper.apply(student, request);
        return studentMapper.toResponse(studentRepository.save(student));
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
    public PageResponse<StudentResponse> search(String keyword, String faculty, Pageable pageable) {
        return PageResponse.from(
                studentRepository.findAll(StudentSpecifications.search(keyword, faculty), pageable)
                        .map(studentMapper::toResponse));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        studentRepository.delete(findOrThrow(id));
    }

    private Student findOrThrow(Long id) {
        return studentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Student", id));
    }
}
