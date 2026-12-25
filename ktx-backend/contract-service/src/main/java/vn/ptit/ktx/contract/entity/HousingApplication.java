package vn.ptit.ktx.contract.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;
import vn.ptit.ktx.common.entity.BaseEntity;

@Entity
@Table(name = "housing_applications")
@Getter
@Setter
public class HousingApplication extends BaseEntity {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private Long roomId;
    private String roomLabel;
    private BigDecimal monthlyFee;
    private Long sourceId;
    private String sourceLabel;
    private LocalDate startDate;
    private LocalDate endDate;
    private String reason;
    private String status;
    private String decision;
    private Long reviewedBy;
    private Long contractId;
}
