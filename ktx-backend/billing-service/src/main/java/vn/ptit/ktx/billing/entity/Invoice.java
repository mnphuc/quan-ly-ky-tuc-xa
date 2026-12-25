package vn.ptit.ktx.billing.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.ptit.ktx.common.entity.BaseEntity;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "invoices")
public class Invoice extends BaseEntity {

    @Column(name = "invoice_code", nullable = false, unique = true, length = 40)
    private String invoiceCode;

    @Column(name = "contract_id", nullable = false)
    private Long contractId;

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "billing_month", nullable = false)
    private Integer month;

    @Column(name = "billing_year", nullable = false)
    private Integer year;

    @Column(name = "room_fee", nullable = false, precision = 15, scale = 2)
    private BigDecimal roomFee;

    @Column(name = "electricity_fee", nullable = false, precision = 15, scale = 2)
    private BigDecimal electricityFee;

    @Column(name = "water_fee", nullable = false, precision = 15, scale = 2)
    private BigDecimal waterFee;

    @Column(name = "service_fee", nullable = false, precision = 15, scale = 2)
    private BigDecimal serviceFee;

    @Column(name = "shared_by", nullable = false)
    private Integer sharedBy = 1;

    @Column(name = "days_stayed")
    private Integer daysStayed;

    @Column(name = "period_days")
    private Integer periodDays;

    @Column(name = "total_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private InvoiceStatus status = InvoiceStatus.UNPAID;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    private String studentName;
    private String studentCode;
    private String roomNumber;
    private String buildingName;
    private Long paidBy;

    public InvoiceStatus statusOn(LocalDate date) {
        return status == InvoiceStatus.UNPAID && dueDate.isBefore(date)
                ? InvoiceStatus.OVERDUE
                : status;
    }
}
