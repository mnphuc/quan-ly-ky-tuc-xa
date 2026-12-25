package vn.ptit.ktx.room.controller;

import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.room.dto.request.RoomRequest;
import vn.ptit.ktx.room.dto.response.RoomResponse;
import vn.ptit.ktx.room.entity.GenderRestriction;
import vn.ptit.ktx.room.entity.RoomStatus;
import vn.ptit.ktx.room.service.RoomService;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final RoomService roomService;

    @PostMapping
    public ResponseEntity<ApiResponse<RoomResponse>> create(@Valid @RequestBody RoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.created(roomService.create(request)));
    }

    @GetMapping
    public ApiResponse<PageResponse<RoomResponse>> list(
            @RequestParam(required = false) Long buildingId,
            @RequestParam(required = false) RoomStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        return ApiResponse.ok(roomService.list(buildingId, status, pageable));
    }

    @GetMapping("/available")
    public ApiResponse<List<RoomResponse>> available(
            @RequestParam(required = false) Long buildingId,
            @RequestParam(required = false) GenderRestriction gender) {
        return ApiResponse.ok(roomService.listAvailable(buildingId, gender));
    }

    @GetMapping("/batch")
    public ApiResponse<List<RoomResponse>> batch(@RequestParam(required = false) List<Long> ids) {
        return ApiResponse.ok(roomService.getByIds(ids));
    }

    @GetMapping("/{id}")
    public ApiResponse<RoomResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(roomService.getById(id));
    }

    @PutMapping("/{id}")
    public ApiResponse<RoomResponse> update(@PathVariable Long id, @Valid @RequestBody RoomRequest request) {
        return ApiResponse.ok("Updated", roomService.update(id, request));
    }

    @PutMapping("/{id}/occupancy/transfer")
    public ApiResponse<Void> transfer(@PathVariable Long id, @RequestParam Long to, @RequestParam String gender,
            @RequestParam BigDecimal fee) {
        roomService.transfer(id, to, gender, fee);
        return ApiResponse.ok("Transferred", null);
    }

    @PutMapping("/{id}/occupancy/increase")
    public ApiResponse<RoomResponse> increaseOccupancy(@PathVariable Long id) {
        return ApiResponse.ok("Occupancy increased", roomService.increaseOccupancy(id));
    }

    @PutMapping("/{id}/occupancy/decrease")
    public ApiResponse<RoomResponse> decreaseOccupancy(@PathVariable Long id) {
        return ApiResponse.ok("Occupancy decreased", roomService.decreaseOccupancy(id));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        roomService.delete(id);
        return ApiResponse.ok("Deleted", null);
    }
}
