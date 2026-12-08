package vn.ptit.ktx.billing.client;

import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import vn.ptit.ktx.billing.client.dto.ContractInfo;
import vn.ptit.ktx.billing.client.dto.RoomOccupantInfo;
import vn.ptit.ktx.common.dto.ApiResponse;

@FeignClient(name = "contract-service", path = "/api/contracts")
public interface ContractClient {

    @GetMapping("/{id}")
    ApiResponse<ContractInfo> getById(@PathVariable("id") Long id);

    @GetMapping("/internal/rooms/{roomId}/occupants")
    ApiResponse<List<RoomOccupantInfo>> findOccupants(
            @PathVariable("roomId") Long roomId, @RequestParam("month") int month, @RequestParam("year") int year);
}
