package vn.ptit.ktx.billing.mapper;

import java.time.LocalDate;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.billing.dto.response.InvoiceResponse;
import vn.ptit.ktx.billing.entity.Invoice;

@Component
public class InvoiceMapper {

    public InvoiceResponse toResponse(Invoice invoice, LocalDate today) {
        return InvoiceResponse.builder()
                .id(invoice.getId())
                .studentName(invoice.getStudentName())
                .studentCode(invoice.getStudentCode())
                .roomNumber(invoice.getRoomNumber())
                .buildingName(invoice.getBuildingName())
                .paidBy(invoice.getPaidBy())
                .invoiceCode(invoice.getInvoiceCode())
                .contractId(invoice.getContractId())
                .roomId(invoice.getRoomId())
                .studentId(invoice.getStudentId())
                .month(invoice.getMonth())
                .year(invoice.getYear())
                .roomFee(invoice.getRoomFee())
                .electricityFee(invoice.getElectricityFee())
                .waterFee(invoice.getWaterFee())
                .serviceFee(invoice.getServiceFee())
                .sharedBy(invoice.getSharedBy())
                .daysStayed(invoice.getDaysStayed())
                .periodDays(invoice.getPeriodDays())
                .totalAmount(invoice.getTotalAmount())
                .status(invoice.statusOn(today).name())
                .dueDate(invoice.getDueDate())
                .paidAt(invoice.getPaidAt())
                .build();
    }
}
