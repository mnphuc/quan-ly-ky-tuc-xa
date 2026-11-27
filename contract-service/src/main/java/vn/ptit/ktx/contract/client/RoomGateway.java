package vn.ptit.ktx.contract.client;

import feign.FeignException;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.contract.client.dto.RoomInfo;

@Slf4j
@Component
@RequiredArgsConstructor
public class RoomGateway {

    private final RoomClient roomClient;

    public RoomInfo getRoom(Long roomId) {
        try {
            return roomClient.getById(roomId).getData();
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Room", roomId);
        } catch (FeignException e) {
            throw unavailable();
        }
    }

    public Map<Long, RoomInfo> findByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        try {
            List<RoomInfo> rooms = roomClient.getByIds(List.copyOf(ids)).getData();
            if (rooms == null) {
                return Map.of();
            }
            return rooms.stream().collect(Collectors.toMap(RoomInfo::getId, Function.identity(), (a, b) -> a));
        } catch (FeignException e) {
            log.warn("Could not fetch room details for enrichment: {}", e.getMessage());
            return Map.of();
        }
    }

    public RoomInfo increaseOccupancy(Long roomId) {
        try {
            return roomClient.increaseOccupancy(roomId).getData();
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Room", roomId);
        } catch (FeignException.BadRequest e) {
            throw new BusinessException("Room cannot accept more occupants", HttpStatus.CONFLICT);
        } catch (FeignException e) {
            throw unavailable();
        }
    }

    public RoomInfo decreaseOccupancy(Long roomId) {
        try {
            return roomClient.decreaseOccupancy(roomId).getData();
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Room", roomId);
        } catch (FeignException e) {
            throw unavailable();
        }
    }

    private BusinessException unavailable() {
        return new BusinessException("Room service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
    }
}
