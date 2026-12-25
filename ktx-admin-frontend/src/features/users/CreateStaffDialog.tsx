import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/api/client'
import { usersApi, type StaffRole } from '@/api/users'
import { FormField } from '@/components/common/FormField'
import { SelectInput } from '@/components/common/SelectInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ROLE_LABELS } from '@/lib/constants'

export function CreateStaffDialog({
  close,
  onCreated,
}: {
  close: () => void
  onCreated: () => void
}) {
  const [role, setRole] = useState<StaffRole>('MANAGER')
  const create = useMutation({
    mutationFn: usersApi.create,
    gcTime: 0,
    onSuccess: () => {
      toast.success('Đã tạo tài khoản nhân sự')
      onCreated()
    },
  })

  return (
    <Dialog open onOpenChange={(open) => !open && !create.isPending && close()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Thêm nhân sự</DialogTitle>
          <DialogDescription>Tạo tài khoản truy cập trang quản lý ký túc xá.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            create.mutate({
              fullName: String(form.get('fullName')).trim(),
              username: String(form.get('username')).trim(),
              email: String(form.get('email')).trim(),
              password: String(form.get('password')),
              role,
            })
          }}
        >
          <FormField label="Họ và tên" htmlFor="fullName">
            <Input id="fullName" name="fullName" required maxLength={100} />
          </FormField>
          <FormField label="Email" htmlFor="email">
            <Input id="email" name="email" type="email" required maxLength={100} />
          </FormField>
          <FormField label="Tên đăng nhập" htmlFor="username">
            <Input
              id="username"
              name="username"
              autoComplete="off"
              required
              pattern="[A-Za-z0-9._\\-]{3,50}"
              title="3–50 ký tự gồm chữ cái không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang"
            />
          </FormField>
          <FormField label="Mật khẩu" htmlFor="password">
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              placeholder="Tối thiểu 8 ký tự"
            />
          </FormField>
          <FormField label="Vai trò" htmlFor="role">
            <SelectInput
              id="role"
              value={role}
              onChange={(v) => setRole(v as StaffRole)}
              options={(['MANAGER', 'ADMIN'] as const).map((value) => ({
                value,
                label: ROLE_LABELS[value],
              }))}
            />
          </FormField>
          <p className="text-sm text-muted-foreground">
            {role === 'ADMIN'
              ? 'Có toàn quyền quản lý ký túc xá và phân quyền người dùng.'
              : 'Quản lý nghiệp vụ ký túc xá, không có quyền quản lý tài khoản.'}
          </p>
          {create.isError && (
            <p role="alert" className="text-sm text-destructive">
              {getErrorMessage(create.error)}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={create.isPending} onClick={close}>
              Hủy
            </Button>
            <Button type="submit" disabled={create.isPending}>
              Tạo tài khoản
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
