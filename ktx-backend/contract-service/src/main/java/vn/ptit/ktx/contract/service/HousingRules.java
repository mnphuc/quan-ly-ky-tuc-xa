package vn.ptit.ktx.contract.service;

import feign.FeignException;
import java.time.LocalDate;
import java.time.ZoneId;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.common.exception.BusinessException;
import vn.ptit.ktx.contract.client.BillingClient;

@Component
@RequiredArgsConstructor
public class HousingRules {
    private final BillingClient billing;

    public LocalDate today() {
        return LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
    }

    public void requireOpenPeriod(Long room, LocalDate start, LocalDate end) {
        if (start.getYear() < 2000 || end.getYear() > 2100) {
            throw new BusinessException("Thời hạn phải nằm trong khoảng năm hỗ trợ lập hóa đơn (2000–2100)");
        }
        try {
            if (billing.closed(room, start.getYear() * 100 + start.getMonthValue(),
                    end.getYear() * 100 + end.getMonthValue())) {
                throw new BusinessException("Phòng đã chốt điện nước trong kỳ bị ảnh hưởng", HttpStatus.CONFLICT);
            }
        } catch (FeignException e) {
            throw new BusinessException("Chưa kiểm tra được kỳ hóa đơn, vui lòng thử lại", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
}
