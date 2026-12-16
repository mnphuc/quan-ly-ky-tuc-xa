import { useState } from 'react'
import { CreditCard, Eye } from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { EmptyState } from '@/components/common/EmptyState'
import { RowActions } from '@/components/common/RowActions'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  formatCurrency,
  formatDate,
  formatRoomName,
  formatStudentName,
} from '@/lib/format'
import type { Invoice, PageResponse } from '@/types'
import { InvoiceDetailDialog } from './InvoiceDetailDialog'
import { usePayInvoice } from './hooks'

interface InvoiceTableProps {
  data: PageResponse<Invoice> | undefined
  isLoading: boolean
  isFetching?: boolean
  isError?: boolean
  onRetry?: () => void
  filterLabel?: string
  onClearFilter?: () => void
  page: number
  onPageChange: (page: number) => void
  showStudent?: boolean
}

export function InvoiceTable({
  data,
  isLoading,
  isFetching,
  isError,
  onRetry,
  filterLabel,
  onClearFilter,
  page,
  onPageChange,
  showStudent = false,
}: InvoiceTableProps) {
  const [viewing, setViewing] = useState<Invoice | null>(null)
  const [paying, setPaying] = useState<Invoice | null>(null)
  const payMutation = usePayInvoice(() => setPaying(null))

  const columns: Column<Invoice>[] = [
    {
      key: 'invoiceCode',
      header: 'Mã hóa đơn',
      cell: (row) => <span className="font-medium">{row.invoiceCode}</span>,
    },
    ...(showStudent
      ? [
          {
            key: 'student',
            header: 'Sinh viên',
            cell: (row: Invoice) => formatStudentName(row),
          },
        ]
      : []),
    {
      key: 'room',
      header: 'Phòng',
      cell: (row) => formatRoomName(row),
    },
    {
      key: 'period',
      header: 'Kỳ',
      cell: (row) => `${String(row.month).padStart(2, '0')}/${row.year}`,
    },
    {
      key: 'total',
      header: 'Tổng tiền',
      cell: (row) => formatCurrency(row.totalAmount),
    },
    {
      key: 'dueDate',
      header: 'Hạn thanh toán',
      cell: (row) => formatDate(row.dueDate),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (row) => <StatusBadge type="invoice" status={row.status} />,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-12 text-right',
      cell: (row) => (
        <RowActions
          label={`hóa đơn ${row.invoiceCode}`}
          actions={[
            {
              label: 'Xem chi tiết',
              icon: <Eye />,
              onSelect: () => setViewing(row),
            },
            {
              label: 'Thanh toán',
              icon: <CreditCard />,
              hidden: row.status === 'PAID',
              onSelect: () => setPaying(row),
            },
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <DataTable
        columns={columns}
        data={data?.content}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        onRetry={onRetry}
        emptyText={
          filterLabel ? (
            <EmptyState
              title={`Không có hóa đơn ở trạng thái “${filterLabel}”`}
              action={
                onClearFilter && (
                  <Button variant="outline" size="sm" onClick={onClearFilter}>
                    Xem tất cả hóa đơn
                  </Button>
                )
              }
            />
          ) : (
            <EmptyState
              title="Chưa có hóa đơn nào"
              description="Tạo hóa đơn hàng tháng cho các hợp đồng đang hiệu lực."
            />
          )
        }
        page={data?.page ?? page}
        totalPages={data?.totalPages}
        totalElements={data?.totalElements}
        onPageChange={onPageChange}
      />
      <InvoiceDetailDialog
        invoice={viewing}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <ConfirmDialog
        open={paying !== null}
        onOpenChange={(open) => !open && setPaying(null)}
        title="Thanh toán hóa đơn"
        description={`Xác nhận thanh toán hóa đơn ${paying?.invoiceCode ?? ''} với số tiền ${formatCurrency(paying?.totalAmount)}?`}
        confirmLabel="Thanh toán"
        loading={payMutation.isPending}
        onConfirm={() => paying && payMutation.mutate(paying.id)}
      />
    </>
  )
}
