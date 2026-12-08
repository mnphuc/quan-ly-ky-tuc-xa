import { useState } from 'react'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { SelectInput } from '@/components/common/SelectInput'
import { Button } from '@/components/ui/button'
import { INVOICE_STATUS_LABELS, PAGE_SIZE } from '@/lib/constants'
import { formatRoomName, formatStudentName } from '@/lib/format'
import type { Contract, InvoiceStatus } from '@/types'
import { useActiveContracts } from '../contracts/hooks'
import { InvoiceGenerateDialog } from './InvoiceGenerateDialog'
import { InvoiceTable } from './InvoiceTable'
import { useInvoices } from './hooks'

const ALL = 'ALL'

const statusFilterOptions = [
  { value: ALL, label: 'Tất cả trạng thái' },
  ...Object.entries(INVOICE_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
]

export default function InvoicesPage() {
  const [statusFilter, setStatusFilter] = useState(ALL)
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)

  const { data, isLoading } = useInvoices({
    status: statusFilter === ALL ? undefined : (statusFilter as InvoiceStatus),
    page,
    size: PAGE_SIZE,
  })
  const { data: contracts = [] } = useActiveContracts()

  const getContractLabel = (contract: Contract) =>
    `${contract.contractCode} - ${formatStudentName(contract)} - ${formatRoomName(contract)}`

  return (
    <>
      <PageHeader
        title="Hóa đơn"
        description="Quản lý hóa đơn tiền phòng, điện, nước hàng tháng"
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus />
            Tạo hóa đơn
          </Button>
        }
      />
      <div className="w-full sm:w-56">
        <SelectInput
          value={statusFilter}
          onChange={(value) => {
            setStatusFilter(value)
            setPage(0)
          }}
          options={statusFilterOptions}
        />
      </div>
      <InvoiceTable
        data={data}
        isLoading={isLoading}
        page={page}
        onPageChange={setPage}
        showStudent
      />
      <InvoiceGenerateDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        contracts={contracts}
        getContractLabel={getContractLabel}
      />
    </>
  )
}
