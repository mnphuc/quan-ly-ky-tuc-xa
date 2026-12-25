package vn.ptit.ktx.room.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.room.dto.request.BuildingRequest;
import vn.ptit.ktx.room.dto.response.BuildingResponse;
import vn.ptit.ktx.room.entity.Building;
import vn.ptit.ktx.room.mapper.BuildingMapper;
import vn.ptit.ktx.room.repository.BuildingRepository;
import vn.ptit.ktx.room.repository.RoomRepository;
import vn.ptit.ktx.room.service.BuildingService;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BuildingServiceImpl implements BuildingService {

    private final BuildingRepository buildingRepository;
    private final RoomRepository roomRepository;
    private final BuildingMapper buildingMapper;

    @Override
    @Transactional
    public BuildingResponse create(BuildingRequest request) {
        if (buildingRepository.existsByCode(request.getCode().trim())) {
            throw new BusinessException("Building code already exists", HttpStatus.CONFLICT);
        }
        return buildingMapper.toResponse(buildingRepository.save(buildingMapper.toEntity(request)));
    }

    @Override
    @Transactional
    public BuildingResponse update(Long id, BuildingRequest request) {
        Building building = buildingRepository.lock(id).orElseThrow(() -> new ResourceNotFoundException("Building", id));
        if (buildingRepository.existsByCodeAndIdNot(request.getCode().trim(), id)) {
            throw new BusinessException("Building code already exists", HttpStatus.CONFLICT);
        }
        if (roomRepository.existsByBuildingIdAndFloorGreaterThan(id, request.getFloors())) {
            throw new BusinessException("Số tầng mới thấp hơn tầng của phòng hiện có", HttpStatus.CONFLICT);
        }
        if (building.getGenderRestriction() != request.getGenderRestriction()
                && !"ANY".equals(request.getGenderRestriction().name())
                && roomRepository.existsByBuildingIdAndCurrentOccupancyGreaterThan(id, 0)) {
            throw new BusinessException("Không thể giới hạn lại giới tính khi tòa còn người ở hoặc giữ chỗ", HttpStatus.CONFLICT);
        }
        buildingMapper.apply(building, request);
        return buildingMapper.toResponse(buildingRepository.save(building));
    }

    @Override
    public BuildingResponse getById(Long id) {
        return buildingMapper.toResponse(findOrThrow(id));
    }

    @Override
    public PageResponse<BuildingResponse> list(Pageable pageable) {
        return PageResponse.from(buildingRepository.findAll(pageable).map(buildingMapper::toResponse));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Building building = buildingRepository.lock(id).orElseThrow(() -> new ResourceNotFoundException("Building", id));
        if (roomRepository.existsByBuildingId(id)) {
            throw new BusinessException("Cannot delete a building that still has rooms", HttpStatus.CONFLICT);
        }
        buildingRepository.delete(building);
    }

    private Building findOrThrow(Long id) {
        return buildingRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Building", id));
    }
}
