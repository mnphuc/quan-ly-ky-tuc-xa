import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Contract } from '@/types'
import { BillingForm } from './BillingForm'

const BILLABLE_STATUSES = new Set(['ACTIVE', 'EXPIRED'])

const isBillable = (contract: Contract) =>
  BILLABLE_STATUSES.has(contract.status) ||
  (contract.status === 'TERMINATED' && !!contract.actualEndDate)

interface InvoiceGenerateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contracts: Contract[]
  getContractLabel: (contract: Contract) => string
}

export function InvoiceGenerateDialog({
  open,
  onOpenChange,
  contracts,
  getContractLabel,
}: InvoiceGenerateDialogProps) {
  const billableContracts = contracts.filter(isBillable)
  const contractOptions = billableContracts.map((contract) => ({
    value: String(contract.id),
    label: getContractLabel(contract),
  }))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto gap-6 [--dialog-p:--spacing(6)] sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Tạo hóa đơn</DialogTitle>
          <DialogDescription>
            Nhập chỉ số điện nước của phòng để hệ thống lưu chỉ số và tính tiền hàng tháng. Tiền
            điện được tính bậc thang theo định mức 4 người một hộ, rồi chia cho các sinh viên theo
            số ngày ở trong kỳ. Khi chuyển phòng, lập riêng hóa đơn cho từng phòng đã ở.
          </DialogDescription>
        </DialogHeader>
        <BillingForm
          contracts={billableContracts}
          contractOptions={contractOptions}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
