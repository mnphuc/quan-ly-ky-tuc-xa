package vn.ptit.ktx.billing.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.ptit.ktx.common.entity.BaseEntity;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "utility_allocations")
public class UtilityAllocation extends BaseEntity {

    @Column(name = "room_bill_id", nullable = false)
    private Long roomBillId;

    @Column(name = "contract_id", nullable = false)
    private Long contractId;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "days_stayed", nullable = false)
    private Integer daysStayed;

    @Column(name = "electricity_share", nullable = false, precision = 15, scale = 2)
    private BigDecimal electricityShare;

    @Column(name = "water_share", nullable = false, precision = 15, scale = 2)
    private BigDecimal waterShare;
}
