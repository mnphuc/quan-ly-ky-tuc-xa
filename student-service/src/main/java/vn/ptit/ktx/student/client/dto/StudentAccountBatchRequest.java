package vn.ptit.ktx.student.client.dto;

import java.util.List;

public record StudentAccountBatchRequest(List<StudentAccountRequest> accounts) {
}
