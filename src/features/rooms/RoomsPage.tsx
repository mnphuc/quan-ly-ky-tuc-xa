import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { PageHeader } from '@/components/common/PageHeader'
import { RowActions } from '@/components/common/RowActions'
import { SearchInput } from '@/components/common/SearchInput'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/format'
import type { Room } from '@/types'
import { useAllBuildings } from '../buildings/hooks'
import { RoomFormDialog } from './RoomFormDialog'
import { useDeleteRoom, useRooms } from './hooks'

export default function RoomsPage() {
  const [keyword, setKeyword] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Room | null>(null)
  const [deleting, setDeleting] = useState<Room | null>(null)

  const { data, isLoading } = useRooms({ page: 0, size: 1000 })
  const { data: buildings = [] } = useAllBuildings()
  const deleteMutation = useDeleteRoom(() => setDeleting(null))

  const rooms = useMemo(() => {
    const term = keyword.trim().toLowerCase()
    if (!term) return data?.content
    return data?.content.filter(
      (room) =>
        room.roomNumber.toLowerCase().includes(term) ||
        room.buildingName?.toLowerCase().includes(term) ||
        room.roomType?.toLowerCase().includes(term),
    )
  }, [data, keyword])

  const columns: Column<Room>[] = [
    {
      key: 'roomNumber',
      header: 'Phòng',
      cell: (row) => <span className="font-medium">{row.roomNumber}</span>,
    },
    { key: 'building', header: 'Tòa nhà', cell: (row) => row.buildingName },
    { key: 'floor', header: 'Tầng', cell: (row) => row.floor },
    { key: 'roomType', header: 'Loại phòng', cell: (row) => row.roomType },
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
      <SearchInput
        value={keyword}
        onChange={setKeyword}
        placeholder="Tìm theo số phòng, tòa nhà, loại phòng..."
      />
      <DataTable
        columns={columns}
        data={rooms}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyText="Chưa có phòng nào"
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
