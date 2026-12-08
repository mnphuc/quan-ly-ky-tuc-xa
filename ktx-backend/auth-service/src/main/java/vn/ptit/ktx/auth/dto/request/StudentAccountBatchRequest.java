package vn.ptit.ktx.auth.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;
import lombok.Data;

@Data
public class StudentAccountBatchRequest {

    @NotEmpty
    @Size(max = 500)
    private List<@Valid StudentAccountRequest> accounts;
}
