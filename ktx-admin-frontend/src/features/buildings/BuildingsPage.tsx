import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { RowActions } from '@/components/common/RowActions'
import { Button } from '@/components/ui/button'
import { GENDER_RESTRICTION_LABELS, PAGE_SIZE } from '@/lib/constants'
import type { Building } from '@/types'
import { BuildingFormDialog } from './BuildingFormDialog'
import { useBuildings, useDeleteBuilding } from './hooks'

export default function BuildingsPage() {
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Building | null>(null)
  const [deleting, setDeleting] = useState<Building | null>(null)

  const { data, isLoading, isFetching, isError, refetch } = useBuildings({ page, size: PAGE_SIZE })
  const deleteMutation = useDeleteBuilding(() => setDeleting(null))

  const columns: Column<Building>[] = [
    {
      key: 'code',
      header: 'Mã tòa',
      cell: (row) => <span className="font-medium">{row.code}</span>,
    },
    { key: 'name', header: 'Tên tòa nhà', cell: (row) => row.name },
    {
      key: 'genderRestriction',
      header: 'Đối tượng',
      cell: (row) =>
        GENDER_RESTRICTION_LABELS[row.genderRestriction] ?? row.genderRestriction,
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
          label={row.name}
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
      <DataTable
        columns={columns}
        data={data?.content}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        onRetry={() => refetch()}
        emptyText={
          <EmptyState
            title="Chưa có tòa nhà nào"
            description="Thêm tòa nhà trước để có thể tạo phòng ở."
          />
        }
        page={data?.page ?? page}
        totalPages={data?.totalPages}
        totalElements={data?.totalElements}
        onPageChange={setPage}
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
