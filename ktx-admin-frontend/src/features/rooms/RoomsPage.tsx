import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { PageHeader } from '@/components/common/PageHeader'
import { RowActions } from '@/components/common/RowActions'
import { SelectInput } from '@/components/common/SelectInput'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  GENDER_RESTRICTION_LABELS,
  PAGE_SIZE,
  ROOM_STATUS_LABELS,
  ROOM_TYPE_LABELS,
} from '@/lib/constants'
import { formatCurrency } from '@/lib/format'
import type { Room, RoomStatus } from '@/types'
import { useAllBuildings } from '../buildings/hooks'
import { RoomFormDialog } from './RoomFormDialog'
import { useDeleteRoom, useRooms } from './hooks'

const ALL = 'ALL'

const statusFilterOptions = [
  { value: ALL, label: 'Tất cả trạng thái' },
  ...Object.entries(ROOM_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
]

export default function RoomsPage() {
  const [buildingFilter, setBuildingFilter] = useState(ALL)
  const [statusFilter, setStatusFilter] = useState(ALL)
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Room | null>(null)
  const [deleting, setDeleting] = useState<Room | null>(null)

  const { data, isLoading } = useRooms({
    buildingId: buildingFilter === ALL ? undefined : Number(buildingFilter),
    status: statusFilter === ALL ? undefined : (statusFilter as RoomStatus),
    page,
    size: PAGE_SIZE,
  })
  const { data: buildings = [] } = useAllBuildings()
  const deleteMutation = useDeleteRoom(() => setDeleting(null))

  const buildingFilterOptions = [
    { value: ALL, label: 'Tất cả tòa nhà' },
    ...buildings.map((building) => ({
      value: String(building.id),
      label: `${building.code} - ${building.name}`,
    })),
  ]

  const columns: Column<Room>[] = [
    {
      key: 'roomNumber',
      header: 'Phòng',
      cell: (row) => <span className="font-medium">{row.roomNumber}</span>,
    },
    {
      key: 'building',
      header: 'Tòa nhà',
      cell: (row) => `${row.buildingCode} - ${row.buildingName}`,
    },
    {
      key: 'genderRestriction',
      header: 'Đối tượng',
      cell: (row) =>
        GENDER_RESTRICTION_LABELS[row.genderRestriction] ?? row.genderRestriction,
    },
    { key: 'floor', header: 'Tầng', cell: (row) => row.floor },
    {
      key: 'roomType',
      header: 'Loại phòng',
      cell: (row) => ROOM_TYPE_LABELS[row.roomType] ?? row.roomType,
    },
    {
      key: 'occupancy',
      header: 'Sức chứa',
      cell: (row) => `${row.currentOccupancy}/${row.capacity}`,
    },
    {
      key: 'price',
      header: 'Giá / tháng',
      cell: (row) => formatCurrency(row.pricePerMonth),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (row) => <StatusBadge type="room" status={row.status} />,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-12 text-right',
      cell: (row) => (
        <RowActions
          actions={[
            {
              label: 'Chỉnh sửa',
              icon: <Pencil />,
              onSelect: () => {
                setEditing(row)
                setFormOpen(true)
              },
            },
            {
              label: 'Xóa',
              icon: <Trash2 />,
              destructive: true,
              onSelect: () => setDeleting(row),
            },
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Phòng"
        description="Quản lý phòng ở và tình trạng sử dụng"
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus />
            Thêm phòng
          </Button>
        }
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="w-full sm:w-64">
          <SelectInput
            value={buildingFilter}
            onChange={(value) => {
              setBuildingFilter(value)
              setPage(0)
            }}
            options={buildingFilterOptions}
          />
        </div>
        <div className="w-full sm:w-48">
          <SelectInput
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value)
              setPage(0)
            }}
            options={statusFilterOptions}
          />
        </div>
      </div>
      <DataTable
        columns={columns}
        data={data?.content}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyText="Chưa có phòng nào"
        page={data?.page ?? page}
        totalPages={data?.totalPages}
        totalElements={data?.totalElements}
        onPageChange={setPage}
      />
      <RoomFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        room={editing}
        buildings={buildings}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xóa phòng"
        description={`Bạn có chắc chắn muốn xóa phòng ${deleting?.roomNumber ?? ''}?`}
        confirmLabel="Xóa"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </>
  )
}
