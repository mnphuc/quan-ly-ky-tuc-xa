package vn.ptit.ktx.room.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import vn.ptit.ktx.room.entity.GenderRestriction;

@Data
public class BuildingRequest {

    @NotBlank
    @Size(max = 20)
    private String code;

    @NotBlank
    @Size(max = 100)
    private String name;

    @NotNull
    private GenderRestriction genderRestriction = GenderRestriction.ANY;

    @NotNull
    @Min(1)
    private Integer floors;

    @Size(max = 500)
    private String description;
}
