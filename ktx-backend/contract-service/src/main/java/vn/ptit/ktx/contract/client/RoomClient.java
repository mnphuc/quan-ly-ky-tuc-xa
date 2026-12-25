package vn.ptit.ktx.contract.client;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.contract.client.dto.RoomInfo;

@FeignClient(name = "room-service", path = "/api/rooms")
public interface RoomClient {

    @GetMapping("/{id}")
    ApiResponse<RoomInfo> getById(@PathVariable("id") Long id);

    @GetMapping("/batch")
    ApiResponse<List<RoomInfo>> getByIds(@RequestParam("ids") List<Long> ids);

    @PutMapping("/{id}/occupancy/transfer")
    ApiResponse<Void> transfer(@PathVariable("id") Long id, @RequestParam("to") Long to,
            @RequestParam("gender") String gender, @RequestParam("fee") BigDecimal fee);

    @PutMapping("/{id}/occupancy/increase")
    ApiResponse<RoomInfo> increaseOccupancy(@PathVariable("id") Long id);

    @PutMapping("/{id}/occupancy/decrease")
    ApiResponse<RoomInfo> decreaseOccupancy(@PathVariable("id") Long id);
}
