import { useState } from 'react'
import { Eye } from 'lucide-react'
import { DataTable, type Column } from '@/components/common/DataTable'
import { RowActions } from '@/components/common/RowActions'
import { StatusBadge } from '@/components/common/StatusBadge'
import {
  formatCurrency,
  formatDate,
  formatRoomName,
} from '@/lib/format'
import type { Invoice, PageResponse } from '@/types'
import { InvoiceDetailDialog } from './InvoiceDetailDialog'

interface InvoiceTableProps {
  data: PageResponse<Invoice> | undefined
  filtered: boolean
  isLoading: boolean
  page: number
  onPageChange: (page: number) => void
}

export function InvoiceTable({
  data,
  filtered,
  isLoading,
  page,
  onPageChange,
}: InvoiceTableProps) {
  const [viewing, setViewing] = useState<Invoice | null>(null)

  const columns: Column<Invoice>[] = [
    {
      key: 'invoiceCode',
      header: 'Mã hóa đơn',
      cell: (row) => <span className="font-medium">{row.invoiceCode}</span>,
    },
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
          actions={[
            {
              label: 'Xem chi tiết',
              icon: <Eye />,
              onSelect: () => setViewing(row),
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
        emptyText={filtered ? 'Không có hóa đơn phù hợp với bộ lọc' : 'Chưa có hóa đơn nào'}
        page={data?.page ?? page}
        totalPages={data?.totalPages}
        totalElements={data?.totalElements}
        onPageChange={onPageChange}
      />
      <InvoiceDetailDialog
        invoice={viewing}
        onOpenChange={(open) => !open && setViewing(null)}
      />
    </>
  )
}
