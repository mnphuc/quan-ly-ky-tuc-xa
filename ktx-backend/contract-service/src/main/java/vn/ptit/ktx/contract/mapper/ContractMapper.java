package vn.ptit.ktx.contract.mapper;

import org.springframework.stereotype.Component;
import vn.ptit.ktx.contract.dto.response.ContractResponse;
import vn.ptit.ktx.contract.entity.Contract;

@Component
public class ContractMapper {

    public ContractResponse toResponse(Contract contract) {
        return ContractResponse.builder()
                .id(contract.getId())
                .studentName(contract.getStudentName())
                .studentCode(contract.getStudentCode())
                .roomNumber(contract.getRoomNumber())
                .buildingName(contract.getBuildingName())
                .contractCode(contract.getContractCode())
                .studentId(contract.getStudentId())
                .roomId(contract.getRoomId())
                .startDate(contract.getStartDate())
                .endDate(contract.getEndDate())
                .actualEndDate(contract.getActualEndDate())
                .monthlyFee(contract.getMonthlyFee())
                .deposit(contract.getDeposit())
                .transferIn(contract.isTransferIn())
                .transferOut(contract.isTransferOut())
                .status(contract.getStatus().name())
                .signedFileName(contract.getSignedFileName())
                .signedFileSize(contract.getSignedFileSize())
                .signedUploadedAt(contract.getSignedUploadedAt())
                .build();
    }
}
