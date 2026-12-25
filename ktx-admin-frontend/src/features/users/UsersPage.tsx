import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Lock, LockOpen, Plus, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { KeyRound } from 'lucide-react'
import { apiClient, unwrap, getErrorMessage } from '@/api/client'
import { usersApi, type StaffRole } from '@/api/users'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { PageHeader } from '@/components/common/PageHeader'
import { RowActions } from '@/components/common/RowActions'
import { SearchInput } from '@/components/common/SearchInput'
import { SelectInput } from '@/components/common/SelectInput'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { useDebounce } from '@/hooks/useDebounce'
import { PAGE_SIZE, ROLE_LABELS } from '@/lib/constants'
import type { User } from '@/types'
import { CreateStaffDialog } from './CreateStaffDialog'

type Change = { user: User; role: StaffRole } | { user: User; enabled: boolean }

export default function UsersPage() {
  const { user } = useAuth()
  const client = useQueryClient()
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [creating, setCreating] = useState(false)
  const [recovery, setRecovery] = useState<User | null>(null)
  const issue = useMutation({
    mutationFn: (id: number) => unwrap<string>(apiClient.post('/auth/users/' + id + '/recovery')),
    gcTime: 0,
  })
  const [change, setChange] = useState<Change | null>(null)
  const keyword = useDebounce(search.trim())
  const params = {
    page,
    size: PAGE_SIZE,
    keyword,
    role: role === 'all' ? undefined : role,
    enabled: status === 'all' ? undefined : status === 'active',
  }
  const query = useQuery({
    queryKey: ['users', params],
    queryFn: () => usersApi.list(params),
  })
  const refresh = () => client.invalidateQueries({ queryKey: ['users'] })
  const update = useMutation({
    mutationFn: (action: Change) =>
      usersApi.update(
        action.user.id,
        'role' in action ? { role: action.role } : { enabled: action.enabled },
      ),
    onSuccess: () => {
      toast.success('Đã cập nhật tài khoản')
      setChange(null)
      if (
        query.data?.content.length === 1 &&
        page > 0 &&
        change &&
        ('role' in change ? role !== 'all' : status !== 'all')
      )
        setPage(page - 1)
      void refresh()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const columns: Column<User>[] = [
    {
      key: 'user',
      header: 'Người dùng',
      cell: (row) => (
        <div>
          <div className="font-medium">{row.fullName}</div>
          <div className="text-xs text-muted-foreground">{row.username}</div>
        </div>
      ),
    },
    { key: 'email', header: 'Email', cell: (row) => row.email },
    { key: 'role', header: 'Vai trò', cell: (row) => ROLE_LABELS[row.role] },
    {
      key: 'enabled',
      header: 'Trạng thái',
      cell: (row) => (
        <Badge variant={row.enabled ? 'secondary' : 'destructive'}>
          {row.enabled ? 'Hoạt động' : 'Đã khóa'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-14 text-right',
      cell: (row) =>
        row.id === user?.id ? (
          <span className="text-xs text-muted-foreground">Bạn</span>
        ) : (
          <RowActions
            label={row.username}
            actions={[
              {
                label: 'Cấp mã khôi phục',
                icon: <KeyRound />,
                hidden: !row.enabled,
                onSelect: () => {
                  issue.reset()
                  setRecovery(row)
                },
              },
              {
                label: 'Đổi vai trò',
                icon: <ShieldCheck />,
                hidden: row.role === 'STUDENT',
                onSelect: () =>
                  setChange({ user: row, role: row.role === 'ADMIN' ? 'MANAGER' : 'ADMIN' }),
              },
              {
                label: row.enabled ? 'Khóa tài khoản' : 'Mở khóa tài khoản',
                icon: row.enabled ? <Lock /> : <LockOpen />,
                destructive: row.enabled,
                onSelect: () => setChange({ user: row, enabled: !row.enabled }),
              },
            ]}
          />
        ),
    },
  ]

  return (
    <>
      {recovery && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !issue.isPending) {
              issue.reset()
              setRecovery(null)
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{issue.data ? 'Email mô phỏng' : 'Cấp mã khôi phục'}</DialogTitle>
              <DialogDescription>
                {recovery.username} · {recovery.email}
              </DialogDescription>
            </DialogHeader>
            {issue.data ? (
              <>
                <code className="rounded bg-muted p-3 text-center text-lg select-all">
                  {issue.data}
                </code>
                <p className="text-sm">
                  Mã chỉ hiện một lần, có hiệu lực 15 phút. Người dùng chọn “Quên mật khẩu?” tại
                  trang đăng nhập để đặt mật khẩu mới.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm">
                  Mã mới sẽ thay thế mã cũ. Chỉ chuyển mã cho chủ tài khoản đã xác minh.
                </p>
                {issue.isError && <p role="alert">{getErrorMessage(issue.error)}</p>}
                <Button disabled={issue.isPending} onClick={() => issue.mutate(recovery.id)}>
                  Tạo mã
                </Button>
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
      <PageHeader
        title="Người dùng"
        description="Quản lý tài khoản và phân quyền nhân sự. Tạo tài khoản sinh viên tại mục Sinh viên."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus />
            Thêm nhân sự
          </Button>
        }
      />
      <div className="flex flex-wrap gap-3">
        <SearchInput
          value={search}
          placeholder="Tìm theo tên, tên đăng nhập, email"
          onChange={(v) => {
            setSearch(v)
            setPage(0)
          }}
        />
        <div className="w-44">
          <SelectInput
            aria-label="Vai trò"
            value={role}
            onChange={(v) => {
              setRole(v)
              setPage(0)
            }}
            options={[
              { value: 'all', label: 'Tất cả vai trò' },
              ...Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label })),
            ]}
          />
        </div>
        <div className="w-44">
          <SelectInput
            aria-label="Trạng thái"
            value={status}
            onChange={(v) => {
              setStatus(v)
              setPage(0)
            }}
            options={[
              { value: 'all', label: 'Tất cả trạng thái' },
              { value: 'active', label: 'Hoạt động' },
              { value: 'locked', label: 'Đã khóa' },
            ]}
          />
        </div>
      </div>
      <DataTable
        columns={columns}
        data={query.data?.content}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyText="Không tìm thấy tài khoản phù hợp"
        page={page}
        totalPages={query.data?.totalPages}
        totalElements={query.data?.totalElements}
        onPageChange={setPage}
      />
      {creating && (
        <CreateStaffDialog
          close={() => setCreating(false)}
          onCreated={() => {
            setCreating(false)
            setRole('all')
            setStatus('all')
            setSearch('')
            setPage(0)
            void refresh()
          }}
        />
      )}
      {change && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && !update.isPending && setChange(null)}
          title={
            'role' in change
              ? 'Đổi vai trò'
              : change.enabled
                ? 'Mở khóa tài khoản'
                : 'Khóa tài khoản'
          }
          description={
            'role' in change
              ? `Chuyển ${change.user.username} từ ${ROLE_LABELS[change.user.role]} sang ${ROLE_LABELS[change.role]}? Người dùng cần đăng nhập lại. ${change.role === 'ADMIN' ? 'Tài khoản sẽ có quyền quản lý và phân quyền người dùng.' : 'Tài khoản sẽ mất quyền quản lý người dùng.'}`
              : change.enabled
                ? `Cho phép ${change.user.username} đăng nhập lại?`
                : `Khóa ${change.user.username} và kết thúc các phiên đăng nhập hiện tại?`
          }
          destructive={'enabled' in change && !change.enabled}
          loading={update.isPending}
          onConfirm={() => update.mutate(change)}
        />
      )}
    </>
  )
}
