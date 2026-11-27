import { useMemo, useState } from 'react'
import { CircleCheck, CircleX, Plus } from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { PageHeader } from '@/components/common/PageHeader'
import { RowActions } from '@/components/common/RowActions'
import { SelectInput } from '@/components/common/SelectInput'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { CONTRACT_STATUS_LABELS, PAGE_SIZE } from '@/lib/constants'
import { formatCurrency, formatDate } from '@/lib/format'
import type { Contract, ContractStatus } from '@/types'
import { useAllRooms, useAvailableRooms } from '../rooms/hooks'
import { useAllStudents } from '../students/hooks'
import { ContractFormDialog } from './ContractFormDialog'
import {
  useApproveContract,
  useContracts,
  useTerminateContract,
} from './hooks'

const ALL = 'ALL'

const statusFilterOptions = [
  { value: ALL, label: 'Tất cả trạng thái' },
  ...Object.entries(CONTRACT_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
]

export default function ContractsPage() {
  const [statusFilter, setStatusFilter] = useState(ALL)
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [approving, setApproving] = useState<Contract | null>(null)
  const [terminating, setTerminating] = useState<Contract | null>(null)

  const { data, isLoading } = useContracts({
    status: statusFilter === ALL ? undefined : (statusFilter as ContractStatus),
    page,
    size: PAGE_SIZE,
  })
  const { data: students = [] } = useAllStudents()
  const { data: allRooms = [] } = useAllRooms()
  const { data: availableRooms = [] } = useAvailableRooms()

  const studentMap = useMemo(
    () => new Map(students.map((student) => [student.id, student])),
    [students],
  )
  const roomMap = useMemo(
    () => new Map(allRooms.map((room) => [room.id, room])),
    [allRooms],
  )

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
      cell: (row) => studentMap.get(row.studentId)?.fullName ?? `#${row.studentId}`,
    },
    {
      key: 'room',
      header: 'Phòng',
      cell: (row) => {
        const room = roomMap.get(row.roomId)
        return room ? `${room.buildingName} - ${room.roomNumber}` : `#${row.roomId}`
      },
    },
    {
      key: 'period',
      header: 'Thời hạn',
      cell: (row) => `${formatDate(row.startDate)} - ${formatDate(row.endDate)}`,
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
      key: 'actions',
      header: '',
      className: 'w-12 text-right',
      cell: (row) => (
        <RowActions
          actions={[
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
        emptyText="Chưa có hợp đồng nào"
        page={data?.page ?? page}
        totalPages={data?.totalPages}
        totalElements={data?.totalElements}
        onPageChange={setPage}
      />
      <ContractFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        students={students}
        rooms={availableRooms}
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
