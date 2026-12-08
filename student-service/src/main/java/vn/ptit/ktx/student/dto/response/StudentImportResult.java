package vn.ptit.ktx.student.dto.response;

import java.util.List;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StudentImportResult {

    private int totalRows;
    private int successCount;
    private int failedCount;
    private List<RowError> errors;

    public record RowError(int row, String studentCode, String message) {
    }
}
