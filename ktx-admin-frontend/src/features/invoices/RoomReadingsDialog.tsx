import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Room } from '@/types'
import { BillingForm } from './BillingForm'

export function RoomReadingsDialog({ room, onClose }: { room: Room; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Chỉ số điện nước</DialogTitle>
          <DialogDescription>
            {room.buildingName} · Phòng {room.roomNumber}. Chọn kỳ để ghi chỉ số hoặc xem lại lịch
            sử. Bạn có thể chỉnh sửa đến khi lập hóa đơn đầu tiên của kỳ.
          </DialogDescription>
        </DialogHeader>
        <BillingForm roomId={room.id} onClose={onClose} />
      </DialogContent>
    </Dialog>
  )
}
