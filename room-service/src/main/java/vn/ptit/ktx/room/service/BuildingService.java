package vn.ptit.ktx.room.service;

import org.springframework.data.domain.Pageable;
import vn.ptit.ktx.common.dto.PageResponse;
import vn.ptit.ktx.room.dto.request.BuildingRequest;
import vn.ptit.ktx.room.dto.response.BuildingResponse;

public interface BuildingService {

    BuildingResponse create(BuildingRequest request);

    BuildingResponse update(Long id, BuildingRequest request);

    BuildingResponse getById(Long id);

    PageResponse<BuildingResponse> list(Pageable pageable);

    void delete(Long id);
}
