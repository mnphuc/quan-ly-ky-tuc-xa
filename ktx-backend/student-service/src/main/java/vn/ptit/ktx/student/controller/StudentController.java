package vn.ptit.ktx.student.controller;

import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.student.dto.request.StudentRequest;
import vn.ptit.ktx.student.dto.request.StudentUpdateRequest;
import vn.ptit.ktx.student.dto.response.StudentImportResult;
import vn.ptit.ktx.student.dto.response.StudentResponse;
import vn.ptit.ktx.student.service.StudentImportService;
import vn.ptit.ktx.student.service.StudentService;

@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;
    private final StudentImportService studentImportService;

    @PostMapping
    public ResponseEntity<ApiResponse<StudentResponse>> create(@Valid @RequestBody StudentRequest request) {
        if (request.getUserId() != null) {
            throw new BusinessException("Không được tự gán tài khoản cho sinh viên");
        }
        return createProfile(request);
    }

    @PostMapping("/internal/profile")
    public ResponseEntity<ApiResponse<StudentResponse>> createProfile(@Valid @RequestBody StudentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(studentService.create(request)));
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<StudentImportResult> importStudents(@RequestParam("file") MultipartFile file) {
        return ApiResponse.ok("Imported", studentImportService.importStudents(file));
    }

    @GetMapping("/import/template")
    public ResponseEntity<byte[]> importTemplate() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("mau-import-sinh-vien.xlsx", StandardCharsets.UTF_8)
                        .build()
                        .toString())
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(studentImportService.buildTemplate());
    }

    @GetMapping
    public ApiResponse<PageResponse<StudentResponse>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String faculty,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PageRequest pageable = PageRequest.of(
                Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("id").descending());
        return ApiResponse.ok(studentService.search(keyword, faculty, pageable));
    }

    @GetMapping("/me")
    public ApiResponse<StudentResponse> me(@RequestHeader("X-User-Id") Long userId) {
        return ApiResponse.ok(studentService.getByUserId(userId));
    }

    @GetMapping("/batch")
    public ApiResponse<List<StudentResponse>> batch(@RequestParam(required = false) List<Long> ids) {
        return ApiResponse.ok(studentService.getByIds(ids));
    }

    @GetMapping("/{id}")
    public ApiResponse<StudentResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(studentService.getById(id));
    }

    @PutMapping("/{id}")
    public ApiResponse<StudentResponse> update(@PathVariable Long id, @Valid @RequestBody StudentUpdateRequest request) {
        return ApiResponse.ok("Updated", studentService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        studentService.delete(id);
        return ApiResponse.ok("Deleted", null);
    }
}
