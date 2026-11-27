package vn.ptit.ktx.room.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import lombok.Data;
import vn.ptit.ktx.room.entity.RoomStatus;
import vn.ptit.ktx.room.entity.RoomType;

@Data
public class RoomRequest {

    @NotNull
    private Long buildingId;

    @NotBlank
    @Size(max = 20)
    private String roomNumber;

    @NotNull
    @Min(0)
    private Integer floor;

    @NotNull
    private RoomType roomType;

    @NotNull
    @Min(1)
    private Integer capacity;

    @NotNull
    @DecimalMin("0.0")
    private BigDecimal pricePerMonth;

    private RoomStatus status;
}
