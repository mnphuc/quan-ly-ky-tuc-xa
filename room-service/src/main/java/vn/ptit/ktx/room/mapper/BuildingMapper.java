package vn.ptit.ktx.room.mapper;

import org.springframework.stereotype.Component;
import vn.ptit.ktx.room.dto.request.BuildingRequest;
import vn.ptit.ktx.room.dto.response.BuildingResponse;
import vn.ptit.ktx.room.entity.Building;
import vn.ptit.ktx.room.entity.GenderRestriction;

@Component
public class BuildingMapper {

    public Building toEntity(BuildingRequest request) {
        Building building = new Building();
        apply(building, request);
        return building;
    }

    public void apply(Building building, BuildingRequest request) {
        building.setCode(request.getCode().trim());
        building.setName(request.getName().trim());
        building.setGenderRestriction(
                request.getGenderRestriction() == null ? GenderRestriction.ANY : request.getGenderRestriction());
        building.setFloors(request.getFloors());
        building.setDescription(request.getDescription());
    }

    public BuildingResponse toResponse(Building building) {
        return BuildingResponse.builder()
                .id(building.getId())
                .code(building.getCode())
                .name(building.getName())
                .genderRestriction(building.getGenderRestriction().name())
                .floors(building.getFloors())
                .description(building.getDescription())
                .build();
    }
}
