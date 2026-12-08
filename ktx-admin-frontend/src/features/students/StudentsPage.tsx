import { useState } from 'react'
import { FileUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { PageHeader } from '@/components/common/PageHeader'
import { RowActions } from '@/components/common/RowActions'
import { SearchInput } from '@/components/common/SearchInput'
import { Button } from '@/components/ui/button'
import { useDebounce } from '@/hooks/useDebounce'
import { GENDER_LABELS, PAGE_SIZE } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import type { Student } from '@/types'
import { StudentFormDialog } from './StudentFormDialog'
import { StudentImportDialog } from './StudentImportDialog'
import { useDeleteStudent, useStudents } from './hooks'

export default function StudentsPage() {
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [editing, setEditing] = useState<Student | null>(null)
  const [deleting, setDeleting] = useState<Student | null>(null)

  const debouncedKeyword = useDebounce(keyword)
  const { data, isLoading } = useStudents({
    keyword: debouncedKeyword || undefined,
    page,
    size: PAGE_SIZE,
  })
  const deleteMutation = useDeleteStudent(() => setDeleting(null))

  const columns: Column<Student>[] = [
    {
      key: 'studentCode',
      header: 'Mã SV',
      cell: (row) => <span className="font-medium">{row.studentCode}</span>,
    },
    { key: 'fullName', header: 'Họ và tên', cell: (row) => row.fullName },
    {
      key: 'gender',
      header: 'Giới tính',
      cell: (row) => GENDER_LABELS[row.gender] ?? row.gender,
    },
    {
      key: 'dateOfBirth',
      header: 'Ngày sinh',
      cell: (row) => formatDate(row.dateOfBirth),
    },
    { key: 'phone', header: 'Điện thoại', cell: (row) => row.phone ?? '-' },
    { key: 'faculty', header: 'Khoa', cell: (row) => row.faculty ?? '-' },
    {
      key: 'className',
      header: 'Lớp',
      cell: (row) => row.className ?? '-',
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
        title="Sinh viên"
        description="Quản lý hồ sơ sinh viên nội trú"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileUp />
              Nhập Excel
            </Button>
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
            >
              <Plus />
              Thêm sinh viên
            </Button>
          </div>
        }
      />
      <SearchInput
        value={keyword}
        onChange={(value) => {
          setKeyword(value)
          setPage(0)
        }}
        placeholder="Tìm theo mã, họ tên, email..."
      />
      <DataTable
        columns={columns}
        data={data?.content}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyText="Chưa có sinh viên nào"
        page={data?.page ?? page}
        totalPages={data?.totalPages}
        totalElements={data?.totalElements}
        onPageChange={setPage}
      />
      <StudentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        student={editing}
      />
      <StudentImportDialog open={importOpen} onOpenChange={setImportOpen} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xóa sinh viên"
        description={`Bạn có chắc chắn muốn xóa sinh viên ${deleting?.fullName ?? ''}?`}
        confirmLabel="Xóa"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </>
  )
}
