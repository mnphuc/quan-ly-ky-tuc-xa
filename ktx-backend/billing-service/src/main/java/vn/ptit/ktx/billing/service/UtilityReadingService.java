package vn.ptit.ktx.billing.service;

import java.util.List;
import vn.ptit.ktx.billing.dto.request.UtilityReadingRequest;
import vn.ptit.ktx.billing.dto.response.UtilityReadingResponse;

public interface UtilityReadingService {

    UtilityReadingResponse save(UtilityReadingRequest request);

    List<UtilityReadingResponse> listByRoom(Long roomId);

    UtilityReadingResponse get(Long roomId, Integer month, Integer year);
}
