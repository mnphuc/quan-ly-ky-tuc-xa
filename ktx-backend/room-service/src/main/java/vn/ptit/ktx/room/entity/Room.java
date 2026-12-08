package vn.ptit.ktx.room.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.ptit.ktx.common.entity.BaseEntity;
import vn.ptit.ktx.common.exception.BusinessException;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "rooms")
public class Room extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "building_id", nullable = false)
    private Building building;

    @Column(name = "room_number", nullable = false, length = 20)
    private String roomNumber;

    @Column(nullable = false)
    private Integer floor;

    @Enumerated(EnumType.STRING)
    @Column(name = "room_type", nullable = false, length = 20)
    private RoomType roomType;

    @Column(nullable = false)
    private Integer capacity;

    @Column(name = "current_occupancy", nullable = false)
    private Integer currentOccupancy = 0;

    @Column(name = "price_per_month", nullable = false, precision = 15, scale = 2)
    private BigDecimal pricePerMonth;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RoomStatus status = RoomStatus.AVAILABLE;

    public void syncStatus() {
        if (status == RoomStatus.MAINTENANCE) {
            return;
        }
        status = currentOccupancy >= capacity ? RoomStatus.FULL : RoomStatus.AVAILABLE;
    }

    public void increaseOccupancy() {
        if (status == RoomStatus.MAINTENANCE) {
            throw new BusinessException("Room is under maintenance");
        }
        if (currentOccupancy >= capacity) {
            throw new BusinessException("Room is full");
        }
        currentOccupancy++;
        syncStatus();
    }

    public void decreaseOccupancy() {
        if (currentOccupancy <= 0) {
            throw new BusinessException("Room has no occupants");
        }
        currentOccupancy--;
        syncStatus();
    }
}
