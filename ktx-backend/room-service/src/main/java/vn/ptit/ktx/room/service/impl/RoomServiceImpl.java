package vn.ptit.ktx.room.service.impl;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.room.dto.request.RoomRequest;
import vn.ptit.ktx.room.dto.response.RoomResponse;
import vn.ptit.ktx.room.entity.Building;
import vn.ptit.ktx.room.entity.GenderRestriction;
import vn.ptit.ktx.room.entity.Room;
import vn.ptit.ktx.room.entity.RoomStatus;
import vn.ptit.ktx.room.mapper.RoomMapper;
import vn.ptit.ktx.room.repository.BuildingRepository;
import vn.ptit.ktx.room.repository.RoomRepository;
import vn.ptit.ktx.room.repository.RoomSpecifications;
import vn.ptit.ktx.room.service.RoomService;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoomServiceImpl implements RoomService {

    private static final int MAX_BATCH_SIZE = 200;

    private final RoomRepository roomRepository;
    private final BuildingRepository buildingRepository;
    private final RoomMapper roomMapper;

    @Override
    @Transactional
    public RoomResponse create(RoomRequest request) {
        Building building = findBuilding(request.getBuildingId());
        if (roomRepository.existsByBuildingIdAndRoomNumber(building.getId(), request.getRoomNumber().trim())) {
            throw new BusinessException("Room number already exists in this building", HttpStatus.CONFLICT);
        }
        Room room = new Room();
        roomMapper.apply(room, request, building);
        return roomMapper.toResponse(roomRepository.save(room));
    }

    @Override
    @Transactional
    public RoomResponse update(Long id, RoomRequest request) {
        Room room = findForUpdate(id);
        Building building = findBuilding(request.getBuildingId());
        if (roomRepository.existsByBuildingIdAndRoomNumberAndIdNot(
                building.getId(), request.getRoomNumber().trim(), id)) {
            throw new BusinessException("Room number already exists in this building", HttpStatus.CONFLICT);
        }
        if (room.getCurrentOccupancy() > 0 && (!building.getId().equals(room.getBuilding().getId())
                || request.getStatus() == RoomStatus.MAINTENANCE)) {
            throw new BusinessException("Không thể đổi tòa hoặc bảo trì phòng còn người ở hoặc giữ chỗ", HttpStatus.CONFLICT);
        }
        if (request.getCapacity() < room.getCurrentOccupancy()) {
            throw new BusinessException("Capacity cannot be lower than current occupancy");
        }
        roomMapper.apply(room, request, building);
        return roomMapper.toResponse(roomRepository.save(room));
    }

    @Override
    public RoomResponse getById(Long id) {
        return roomMapper.toResponse(findRoom(id));
    }

    @Override
    public List<RoomResponse> getByIds(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return roomRepository.findAllByIdIn(ids.stream().limit(MAX_BATCH_SIZE).toList()).stream()
                .map(roomMapper::toResponse)
                .toList();
    }

    @Override
    public PageResponse<RoomResponse> list(Long buildingId, RoomStatus status, Pageable pageable) {
        return PageResponse.from(
                roomRepository.findAll(RoomSpecifications.filter(buildingId, status, null), pageable)
                        .map(roomMapper::toResponse));
    }

    @Override
    public List<RoomResponse> listAvailable(Long buildingId, GenderRestriction gender) {
        Sort sort = Sort.by("building.code", "roomNumber");
        return roomRepository
                .findAll(RoomSpecifications.filter(buildingId, RoomStatus.AVAILABLE, gender), sort)
                .stream()
                .map(roomMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public RoomResponse increaseOccupancy(Long id) {
        Room room = findForUpdate(id);
        room.increaseOccupancy();
        return roomMapper.toResponse(roomRepository.save(room));
    }

    @Override
    @Transactional
    public RoomResponse decreaseOccupancy(Long id) {
        Room room = findForUpdate(id);
        room.decreaseOccupancy();
        return roomMapper.toResponse(roomRepository.save(room));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Room room = findForUpdate(id);
        if (room.getCurrentOccupancy() > 0) {
            throw new BusinessException("Cannot delete a room that still has occupants", HttpStatus.CONFLICT);
        }
        roomRepository.delete(room);
    }

    @Override
    @Transactional
    public void transfer(Long from, Long to, String gender, BigDecimal fee) {
        if (from.equals(to)) throw new BusinessException("Hai phòng phải khác nhau");
        Room first = findForUpdate(Math.min(from, to));
        Room second = findForUpdate(Math.max(from, to));
        Room source = first.getId().equals(from) ? first : second;
        Room target = first == source ? second : first;
        String rule = target.getBuilding().getGenderRestriction().name();
        if ((!rule.equals("ANY") && !rule.equals(gender)) || target.getPricePerMonth().compareTo(fee) != 0) {
            throw new BusinessException("Điều kiện phòng đã thay đổi");
        }
        target.increaseOccupancy();
        source.decreaseOccupancy();
    }

    private Room findRoom(Long id) {
        return roomRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Room", id));
    }

    private Room findForUpdate(Long id) {
        return roomRepository.findByIdForUpdate(id).orElseThrow(() -> new ResourceNotFoundException("Room", id));
    }

    private Building findBuilding(Long id) {
        return buildingRepository.lock(id).orElseThrow(() -> new ResourceNotFoundException("Building", id));
    }
}
