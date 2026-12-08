package vn.ptit.ktx.room.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class BuildingResponse {

    private Long id;
    private String code;
    private String name;
    private String genderRestriction;
    private Integer floors;
    private String description;
}
