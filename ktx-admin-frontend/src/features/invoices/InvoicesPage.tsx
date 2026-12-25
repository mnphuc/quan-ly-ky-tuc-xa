import { useState } from 'react'
import { ALL, useSearchParamFilter } from '@/hooks/useSearchParamFilter'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { SelectInput } from '@/components/common/SelectInput'
import { Button } from '@/components/ui/button'
import { INVOICE_STATUS_LABELS, PAGE_SIZE } from '@/lib/constants'
import { formatRoomName, formatStudentName } from '@/lib/format'
import type { Contract, InvoiceStatus } from '@/types'
import { useBillingContracts } from '../contracts/hooks'
import { InvoiceGenerateDialog } from './InvoiceGenerateDialog'
import { InvoiceTable } from './InvoiceTable'
import { useInvoices } from './hooks'

const statusFilterOptions = [
  { value: ALL, label: 'Tất cả trạng thái' },
  ...Object.entries(INVOICE_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
]

export default function InvoicesPage() {
  const [statusFilter, setStatusFilter] = useSearchParamFilter(
    'status',
    Object.keys(INVOICE_STATUS_LABELS),
  )
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)

  const { data, isLoading, isFetching, isError, refetch } = useInvoices({
    status: statusFilter === ALL ? undefined : (statusFilter as InvoiceStatus),
    page,
    size: PAGE_SIZE,
  })
  const { data: contracts = [] } = useBillingContracts()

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
          aria-label="Lọc theo trạng thái hóa đơn"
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
        isFetching={isFetching}
        isError={isError}
        onRetry={() => refetch()}
        filterLabel={
          statusFilter !== ALL
            ? INVOICE_STATUS_LABELS[statusFilter as InvoiceStatus]
            : undefined
        }
        onClearFilter={() => {
          setStatusFilter(ALL)
          setPage(0)
        }}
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
