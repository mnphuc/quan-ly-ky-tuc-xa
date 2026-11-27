import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { PageHeader } from '@/components/common/PageHeader'
import { RowActions } from '@/components/common/RowActions'
import { SearchInput } from '@/components/common/SearchInput'
import { Button } from '@/components/ui/button'
import { BUILDING_GENDER_LABELS } from '@/lib/constants'
import type { Building } from '@/types'
import { BuildingFormDialog } from './BuildingFormDialog'
import { useBuildings, useDeleteBuilding } from './hooks'

export default function BuildingsPage() {
  const [keyword, setKeyword] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Building | null>(null)
  const [deleting, setDeleting] = useState<Building | null>(null)

  const { data, isLoading } = useBuildings({ page: 0, size: 1000 })
  const deleteMutation = useDeleteBuilding(() => setDeleting(null))

  const buildings = useMemo(() => {
    const term = keyword.trim().toLowerCase()
    if (!term) return data?.content
    return data?.content.filter(
      (building) =>
        building.code.toLowerCase().includes(term) ||
        building.name.toLowerCase().includes(term),
    )
  }, [data, keyword])

  const columns: Column<Building>[] = [
    {
      key: 'code',
      header: 'Mã tòa',
      cell: (row) => <span className="font-medium">{row.code}</span>,
    },
    { key: 'name', header: 'Tên tòa nhà', cell: (row) => row.name },
    {
      key: 'gender',
      header: 'Đối tượng',
      cell: (row) => BUILDING_GENDER_LABELS[row.gender] ?? row.gender,
    },
    { key: 'floors', header: 'Số tầng', cell: (row) => row.floors },
    {
      key: 'description',
      header: 'Mô tả',
      cell: (row) => (
        <span className="text-muted-foreground">{row.description || '-'}</span>
      ),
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
        title="Tòa nhà"
        description="Danh sách các tòa nhà ký túc xá"
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus />
            Thêm tòa nhà
          </Button>
        }
      />
      <SearchInput
        value={keyword}
        onChange={setKeyword}
        placeholder="Tìm theo mã hoặc tên tòa nhà..."
      />
      <DataTable
        columns={columns}
        data={buildings}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyText="Chưa có tòa nhà nào"
      />
      <BuildingFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        building={editing}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xóa tòa nhà"
        description={`Bạn có chắc chắn muốn xóa tòa nhà ${deleting?.name ?? ''}?`}
        confirmLabel="Xóa"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </>
  )
}
