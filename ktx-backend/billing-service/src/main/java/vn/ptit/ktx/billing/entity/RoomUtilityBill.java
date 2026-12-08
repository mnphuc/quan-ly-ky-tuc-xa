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
@Table(name = "room_utility_bills")
public class RoomUtilityBill extends BaseEntity {

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Column(name = "billing_month", nullable = false)
    private Integer month;

    @Column(name = "billing_year", nullable = false)
    private Integer year;

    @Column(name = "electricity_usage", nullable = false, precision = 12, scale = 2)
    private BigDecimal electricityUsage;

    @Column(name = "water_usage", nullable = false, precision = 12, scale = 2)
    private BigDecimal waterUsage;

    @Column(name = "electricity_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal electricityAmount;

    @Column(name = "water_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal waterAmount;

    @Column(name = "occupant_count", nullable = false)
    private Integer occupantCount;

    @Column(name = "norm_factor", nullable = false, precision = 8, scale = 4)
    private BigDecimal normFactor;

    @Column(name = "period_days", nullable = false)
    private Integer periodDays;

    @Column(name = "total_person_days", nullable = false)
    private Integer totalPersonDays;
}
