package vn.ptit.ktx.contract.client;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.common.exception.ResourceNotFoundException;
import vn.ptit.ktx.contract.client.dto.RoomInfo;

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
