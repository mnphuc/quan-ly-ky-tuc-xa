package vn.ptit.ktx.billing.client;

import feign.FeignException;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import vn.ptit.ktx.billing.client.dto.RoomInfo;

@Slf4j
@Component
@RequiredArgsConstructor
public class RoomGateway {

    private final RoomClient roomClient;

    public Map<Long, RoomInfo> findByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        try {
            List<RoomInfo> rooms = roomClient.getByIds(List.copyOf(ids)).getData();
            if (rooms == null) {
                return Map.of();
            }
            return rooms.stream().collect(Collectors.toMap(RoomInfo::getId, Function.identity(), (a, b) -> a));
        } catch (FeignException e) {
            log.warn("Could not fetch room details for enrichment: {}", e.getMessage());
            return Map.of();
        }
    }
}
