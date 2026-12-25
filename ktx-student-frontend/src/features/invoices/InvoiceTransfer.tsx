import { QRCodeSVG } from 'qrcode.react'
import { QRPay } from 'vietnam-qr-pay'
import { formatCurrency } from '@/lib/format'
import type { Invoice } from '@/types'
import { transfer } from './transfer'

export function InvoiceTransfer({ invoice }: { invoice: Invoice }) {
  const { demo, bankBin, account, bankName, holder } = transfer
  const purpose = invoice.invoiceCode
  const amount = Number(invoice.totalAmount)
  const payload = QRPay.initVietQR({
    bankBin,
    bankNumber: account,
    amount: String(amount),
    purpose,
  }).build()

  return (
    <div className="space-y-4">
      {demo && (
        <p className="rounded-md bg-amber-100 px-3 py-2 text-sm font-medium text-amber-950">
          Mã QR demo · Không chuyển tiền
        </p>
      )}
      <div className="flex justify-center">
        <QRCodeSVG
          value={payload}
          size={200}
          marginSize={4}
          title={`Mã VietQR cho hóa đơn ${purpose}`}
          className="rounded-lg bg-white ring-1 ring-border"
        />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border p-3 text-sm">
        <dt className="text-muted-foreground">Ngân hàng</dt>
        <dd className="text-right font-medium">{bankName}</dd>
        <dt className="text-muted-foreground">Chủ tài khoản</dt>
        <dd className="text-right font-medium">{holder}</dd>
        <dt className="text-muted-foreground">Số tài khoản</dt>
        <dd className="text-right font-medium tabular-nums">{account}</dd>
        <dt className="text-muted-foreground">Số tiền</dt>
        <dd className="text-right font-semibold">{formatCurrency(amount)}</dd>
        <dt className="text-muted-foreground">Nội dung</dt>
        <dd className="text-right font-medium">{purpose}</dd>
      </dl>
      <p className="text-sm text-muted-foreground">
        Hóa đơn được cập nhật sau khi cán bộ KTX xác nhận đã nhận tiền.
      </p>
    </div>
  )
}
