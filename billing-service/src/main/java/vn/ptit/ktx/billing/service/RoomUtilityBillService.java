package vn.ptit.ktx.billing.service;

import vn.ptit.ktx.billing.entity.RoomUtilityBill;

public interface RoomUtilityBillService {

    RoomUtilityBill getOrFinalize(Long roomId, int month, int year);
}
