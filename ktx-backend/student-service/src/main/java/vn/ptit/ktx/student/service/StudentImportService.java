package vn.ptit.ktx.student.service;

import org.springframework.web.multipart.MultipartFile;
import vn.ptit.ktx.student.dto.response.StudentImportResult;

public interface StudentImportService {

    StudentImportResult importStudents(MultipartFile file);

    byte[] buildTemplate();
}
