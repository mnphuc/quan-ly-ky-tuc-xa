package vn.ptit.ktx.room.mapper;

import org.springframework.stereotype.Component;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.room.dto.request.RoomRequest;
import vn.ptit.ktx.room.dto.response.RoomResponse;
import vn.ptit.ktx.room.entity.Building;
import vn.ptit.ktx.room.entity.Room;
import vn.ptit.ktx.room.entity.RoomStatus;

@Component
public class RoomMapper {

    public void apply(Room room, RoomRequest request, Building building) {
        if (request.getFloor() > building.getFloors()) {
            throw new BusinessException("Tầng của phòng vượt quá số tầng của tòa nhà");
        }
        room.setBuilding(building);
        room.setRoomNumber(request.getRoomNumber().trim());
        room.setFloor(request.getFloor());
        room.setRoomType(request.getRoomType());
        room.setCapacity(request.getCapacity());
        room.setPricePerMonth(request.getPricePerMonth());
        if (request.getStatus() == RoomStatus.MAINTENANCE) {
            room.setStatus(RoomStatus.MAINTENANCE);
        } else {
            room.setStatus(RoomStatus.AVAILABLE);
            room.syncStatus();
        }
    }

    public RoomResponse toResponse(Room room) {
        Building building = room.getBuilding();
        return RoomResponse.builder()
                .id(room.getId())
                .buildingId(building.getId())
                .buildingCode(building.getCode())
                .buildingName(building.getName())
                .genderRestriction(building.getGenderRestriction().name())
                .roomNumber(room.getRoomNumber())
                .floor(room.getFloor())
                .roomType(room.getRoomType().name())
                .capacity(room.getCapacity())
                .currentOccupancy(room.getCurrentOccupancy())
                .pricePerMonth(room.getPricePerMonth())
                .status(room.getStatus().name())
                .build();
    }
}
