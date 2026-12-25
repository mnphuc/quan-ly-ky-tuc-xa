package vn.ptit.ktx.room.service;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Pageable;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.room.dto.request.RoomRequest;
import vn.ptit.ktx.room.dto.response.RoomResponse;
import vn.ptit.ktx.room.entity.GenderRestriction;
import vn.ptit.ktx.room.entity.RoomStatus;

public interface RoomService {

    RoomResponse create(RoomRequest request);

    RoomResponse update(Long id, RoomRequest request);

    RoomResponse getById(Long id);

    List<RoomResponse> getByIds(Collection<Long> ids);

    PageResponse<RoomResponse> list(Long buildingId, RoomStatus status, Pageable pageable);

    List<RoomResponse> listAvailable(Long buildingId, GenderRestriction gender);

    RoomResponse increaseOccupancy(Long id);

    RoomResponse decreaseOccupancy(Long id);

    void transfer(Long from, Long to, String gender, BigDecimal fee);

    void delete(Long id);
}
