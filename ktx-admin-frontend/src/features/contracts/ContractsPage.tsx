import { useState } from 'react'
import {
  CircleCheck,
  CircleX,
  FileCheck2,
  FileUp,
  Plus,
  Printer,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { ALL, useSearchParamFilter } from '@/hooks/useSearchParamFilter'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { RowActions } from '@/components/common/RowActions'
import { SelectInput } from '@/components/common/SelectInput'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { CONTRACT_STATUS_LABELS, PAGE_SIZE } from '@/lib/constants'
import {
  formatCurrency,
  formatDate,
  formatRoomName,
  formatStudentName,
} from '@/lib/format'
import type { Contract, ContractStatus } from '@/types'
import { useAvailableRooms } from '../rooms/hooks'
import { ContractFormDialog } from './ContractFormDialog'
import { ContractSignedDocumentDialog } from './ContractSignedDocumentDialog'
import {
  useApproveContract,
  useContracts,
  useDownloadSignedContract,
  useTerminateContract,
} from './hooks'

const statusFilterOptions = [
  { value: ALL, label: 'Tất cả trạng thái' },
  ...Object.entries(CONTRACT_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
]

export default function ContractsPage() {
  const [statusFilter, setStatusFilter] = useSearchParamFilter(
    'status',
    Object.keys(CONTRACT_STATUS_LABELS),
  )
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [approving, setApproving] = useState<Contract | null>(null)
  const [terminating, setTerminating] = useState<Contract | null>(null)
  const [signedTarget, setSignedTarget] = useState<Contract | null>(null)
  const navigate = useNavigate()
  const downloadSigned = useDownloadSignedContract()

  const { data, isLoading, isFetching, isError, refetch } = useContracts({
    status: statusFilter === ALL ? undefined : (statusFilter as ContractStatus),
    page,
    size: PAGE_SIZE,
  })
  const { data: availableRooms = [] } = useAvailableRooms()

  const approveMutation = useApproveContract(() => setApproving(null))
  const terminateMutation = useTerminateContract(() => setTerminating(null))

  const columns: Column<Contract>[] = [
    {
      key: 'contractCode',
      header: 'Mã hợp đồng',
      cell: (row) => <span className="font-medium">{row.contractCode}</span>,
    },
    {
      key: 'student',
      header: 'Sinh viên',
      cell: (row) => formatStudentName(row),
    },
    {
      key: 'room',
      header: 'Phòng',
      cell: (row) => formatRoomName(row),
    },
    {
      key: 'period',
      header: 'Thời hạn',
      cell: (row) => `${formatDate(row.startDate)} - ${formatDate(row.actualEndDate ?? row.endDate)}`,
    },
    {
      key: 'monthlyFee',
      header: 'Phí / tháng',
      cell: (row) => formatCurrency(row.monthlyFee),
    },
    {
      key: 'deposit',
      header: 'Đặt cọc',
      cell: (row) => formatCurrency(row.deposit),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (row) => <StatusBadge type="contract" status={row.status} />,
    },
    {
      key: 'signed',
      header: 'Bản đã ký',
      cell: (row) =>
        row.signedFileName ? (
          <Button
            variant="link"
            size="xs"
            className="h-auto max-w-40 px-0"
            title={row.signedFileName}
            disabled={downloadSigned.isPending}
            onClick={() => downloadSigned.mutate(row)}
          >
            <FileCheck2 className="text-emerald-600" />
            <span className="truncate">{row.signedFileName}</span>
          </Button>
        ) : (
          <span className="text-muted-foreground">Chưa có</span>
        ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-12 text-right',
      cell: (row) => (
        <RowActions
          label={`hợp đồng ${row.contractCode}`}
          actions={[
            {
              label: 'Soạn & in hợp đồng',
              icon: <Printer />,
              onSelect: () => navigate(`/contracts/${row.id}/print`),
            },
            {
              label: row.signedFileName ? 'Quản lý bản đã ký' : 'Tải lên bản đã ký',
              icon: <FileUp />,
              onSelect: () => setSignedTarget(row),
            },
            {
              label: 'Duyệt hợp đồng',
              icon: <CircleCheck />,
              hidden: row.status !== 'PENDING',
              onSelect: () => setApproving(row),
            },
            {
              label: 'Chấm dứt hợp đồng',
              icon: <CircleX />,
              destructive: true,
              hidden: row.status !== 'ACTIVE' && row.status !== 'PENDING',
              onSelect: () => setTerminating(row),
            },
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Hợp đồng"
        description="Quản lý hợp đồng nội trú của sinh viên"
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus />
            Tạo hợp đồng
          </Button>
        }
      />
      <div className="w-full sm:w-56">
        <SelectInput
          aria-label="Lọc theo trạng thái hợp đồng"
          value={statusFilter}
          onChange={(value) => {
            setStatusFilter(value)
            setPage(0)
          }}
          options={statusFilterOptions}
        />
      </div>
      <DataTable
        columns={columns}
        data={data?.content}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        onRetry={() => refetch()}
        emptyText={
          statusFilter !== ALL ? (
            <EmptyState
              title={`Không có hợp đồng ở trạng thái “${CONTRACT_STATUS_LABELS[statusFilter as ContractStatus]}”`}
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatusFilter(ALL)
                    setPage(0)
                  }}
                >
                  Xem tất cả hợp đồng
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="Chưa có hợp đồng nào"
              description="Tạo hợp đồng để xếp sinh viên vào phòng."
            />
          )
        }
        page={data?.page ?? page}
        totalPages={data?.totalPages}
        totalElements={data?.totalElements}
        onPageChange={setPage}
      />
      <ContractFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        rooms={availableRooms}
      />
      <ContractSignedDocumentDialog
        contract={signedTarget}
        onOpenChange={(open) => !open && setSignedTarget(null)}
      />
      <ConfirmDialog
        open={approving !== null}
        onOpenChange={(open) => !open && setApproving(null)}
        title="Duyệt hợp đồng"
        description={`Xác nhận duyệt hợp đồng ${approving?.contractCode ?? ''}?`}
        confirmLabel="Duyệt"
        loading={approveMutation.isPending}
        onConfirm={() => approving && approveMutation.mutate(approving.id)}
      />
      <ConfirmDialog
        open={terminating !== null}
        onOpenChange={(open) => !open && setTerminating(null)}
        title="Chấm dứt hợp đồng"
        description={`Bạn có chắc chắn muốn chấm dứt hợp đồng ${terminating?.contractCode ?? ''}?`}
        confirmLabel="Chấm dứt"
        destructive
        loading={terminateMutation.isPending}
        onConfirm={() => terminating && terminateMutation.mutate(terminating.id)}
      />
    </>
  )
}
