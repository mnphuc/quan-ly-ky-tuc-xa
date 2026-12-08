package vn.ptit.ktx.billing.controller;

import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.ptit.ktx.billing.dto.request.UtilityReadingRequest;
import vn.ptit.ktx.billing.dto.response.UtilityReadingResponse;
import vn.ptit.ktx.billing.service.UtilityReadingService;
import vn.ptit.ktx.common.dto.ApiResponse;

@RestController
@RequestMapping("/api/utility-readings")
@RequiredArgsConstructor
public class UtilityReadingController {

    private final UtilityReadingService utilityReadingService;

    @PostMapping
    public ApiResponse<UtilityReadingResponse> save(@Valid @RequestBody UtilityReadingRequest request) {
        return ApiResponse.ok("Saved", utilityReadingService.save(request));
    }

    @GetMapping
    public ApiResponse<List<UtilityReadingResponse>> listByRoom(@RequestParam Long roomId) {
        return ApiResponse.ok(utilityReadingService.listByRoom(roomId));
    }

    @GetMapping("/period")
    public ApiResponse<UtilityReadingResponse> get(
            @RequestParam Long roomId, @RequestParam Integer month, @RequestParam Integer year) {
        return ApiResponse.ok(utilityReadingService.get(roomId, month, year));
    }
}
