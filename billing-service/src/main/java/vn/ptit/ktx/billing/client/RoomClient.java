package vn.ptit.ktx.billing.client;

import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import vn.ptit.ktx.billing.client.dto.RoomInfo;
import vn.ptit.ktx.common.dto.ApiResponse;

@FeignClient(name = "room-service", path = "/api/rooms")
public interface RoomClient {

    @GetMapping("/batch")
    ApiResponse<List<RoomInfo>> getByIds(@RequestParam("ids") List<Long> ids);
}
