import { useState } from 'react'
import { ArrowLeft, QrCode } from 'lucide-react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format'
import type { Invoice } from '@/types'
import { InvoiceTransfer } from './InvoiceTransfer'
import { canShowTransfer } from './transfer'

interface InvoiceDetailDialogProps {
  invoice: Invoice | null
  onOpenChange: (open: boolean) => void
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

export function InvoiceDetailDialog({
  invoice,
  onOpenChange,
}: InvoiceDetailDialogProps) {
  const [transferOpen, setTransferOpen] = useState(false)
  const showTransfer = transferOpen && invoice !== null && canShowTransfer(invoice)

  return (
    <Dialog
      open={invoice !== null}
      onOpenChange={(open) => {
        if (!open) setTransferOpen(false)
        onOpenChange(open)
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        {invoice && (
          <>
            <DialogHeader>
              <DialogTitle>
                {showTransfer ? 'Chuyển khoản bằng VietQR' : `Hóa đơn ${invoice.invoiceCode}`}
              </DialogTitle>
              <DialogDescription>
                {showTransfer ? `Hóa đơn ${invoice.invoiceCode}` : (
                  <>Kỳ thanh toán tháng {invoice.month}/{invoice.year}</>
                )}
              </DialogDescription>
            </DialogHeader>
            {showTransfer ? (
              <>
                <InvoiceTransfer invoice={invoice} />
                <Button variant="outline" onClick={() => setTransferOpen(false)}>
                  <ArrowLeft />
                  Xem lại chi tiết hóa đơn
                </Button>
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Trạng thái</span>
                  <StatusBadge type="invoice" status={invoice.status} />
                </div>
                <Separator />
                <Row label="Tiền phòng" value={formatCurrency(invoice.roomFee)} />
                <Row label="Tiền điện" value={formatCurrency(invoice.electricityFee)} />
                <Row label="Tiền nước" value={formatCurrency(invoice.waterFee)} />
                {(invoice.sharedBy ?? 1) > 1 && (
                  <Row
                    label="Điện nước chia cho"
                    value={`${invoice.sharedBy} người cùng phòng`}
                  />
                )}
                {invoice.daysStayed != null && invoice.periodDays != null && (
                  <Row
                    label="Số ngày ở trong kỳ"
                    value={`${invoice.daysStayed}/${invoice.periodDays} ngày`}
                  />
                )}
                <Row label="Phí dịch vụ" value={formatCurrency(invoice.serviceFee)} />
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="font-medium">Tổng cộng</span>
                  <span className="text-lg font-semibold">
                    {formatCurrency(invoice.totalAmount)}
                  </span>
                </div>
                <Separator />
                <Row label="Hạn thanh toán" value={formatDate(invoice.dueDate)} />
                <Row label="Ngày thanh toán" value={formatDateTime(invoice.paidAt)} />
                {canShowTransfer(invoice) && (
                  <Button className="w-full" onClick={() => setTransferOpen(true)}>
                    <QrCode />
                    Chuyển khoản bằng VietQR
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
