package vn.ptit.ktx.contract.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.ptit.ktx.common.dto.ApiResponse;
import vn.ptit.ktx.contract.service.ContractService;

@RestController
@RequestMapping("/api/contracts/internal")
@RequiredArgsConstructor
public class InternalContractController {

    private final ContractService contractService;

    @GetMapping("/students/{studentId}/has-open")
    public ApiResponse<Boolean> hasOpenContract(@PathVariable Long studentId) {
        return ApiResponse.ok(contractService.hasOpenContract(studentId));
    }

    @GetMapping("/rooms/{roomId}/billable-count")
    public ApiResponse<Long> countBillable(
            @PathVariable Long roomId, @RequestParam int month, @RequestParam int year) {
        return ApiResponse.ok(contractService.countBillableInRoom(roomId, month, year));
    }
}
