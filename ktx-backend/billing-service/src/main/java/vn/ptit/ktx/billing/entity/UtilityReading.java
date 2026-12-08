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
@Table(name = "utility_readings")
public class UtilityReading extends BaseEntity {

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Column(name = "reading_month", nullable = false)
    private Integer month;

    @Column(name = "reading_year", nullable = false)
    private Integer year;

    @Column(name = "electricity_old", nullable = false, precision = 12, scale = 2)
    private BigDecimal electricityOld;

    @Column(name = "electricity_new", nullable = false, precision = 12, scale = 2)
    private BigDecimal electricityNew;

    @Column(name = "water_old", nullable = false, precision = 12, scale = 2)
    private BigDecimal waterOld;

    @Column(name = "water_new", nullable = false, precision = 12, scale = 2)
    private BigDecimal waterNew;

    public BigDecimal electricityUsage() {
        return electricityNew.subtract(electricityOld);
    }

    public BigDecimal waterUsage() {
        return waterNew.subtract(waterOld);
    }
}
