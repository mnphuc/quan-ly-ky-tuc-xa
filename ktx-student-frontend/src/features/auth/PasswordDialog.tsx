import { useState } from 'react'
import { toast } from 'sonner'
import { apiClient, getErrorMessage } from '@/api/client'
import { useAuth } from '@/hooks/useAuth'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/common/FormField'

export function PasswordDialog({
  recovery = false,
  close,
}: {
  recovery?: boolean
  close: () => void
}) {
  const { logout } = useAuth()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{recovery ? 'Đặt lại mật khẩu' : 'Đổi mật khẩu'}</DialogTitle>
          <DialogDescription>
            {recovery
              ? 'Liên hệ quản trị viên để nhận mã dùng một lần từ email mô phỏng. Mã có hiệu lực trong 15 phút.'
              : 'Sau khi thay đổi, bạn cần đăng nhập lại trên tất cả thiết bị.'}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            const { username, code, currentPassword, password, confirm } = Object.fromEntries(
              new FormData(e.currentTarget),
            )
            if (password !== confirm) {
              setError('Mật khẩu xác nhận chưa khớp')
              return
            }
            setPending(true)
            try {
              if (recovery)
                await apiClient.post('/auth/reset-password', { username, code, password })
              else await apiClient.put('/auth/password', { currentPassword, password })
              toast.success('Đã cập nhật mật khẩu. Vui lòng đăng nhập lại.')
              close()
              if (!recovery) logout()
            } catch (err) {
              setError(getErrorMessage(err))
            } finally {
              setPending(false)
            }
          }}
        >
          {recovery ? (
            <>
              <FormField label="Tên đăng nhập" htmlFor="reset-user">
                <Input id="reset-user" name="username" required autoComplete="username" />
              </FormField>
              <FormField label="Mã khôi phục" htmlFor="code">
                <Input id="code" name="code" autoComplete="one-time-code" required />
              </FormField>
            </>
          ) : (
            <FormField label="Mật khẩu hiện tại" htmlFor="current">
              <Input
                id="current"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
              />
            </FormField>
          )}
          <FormField label="Mật khẩu mới" htmlFor="new">
            <Input
              id="new"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Tối thiểu 8 ký tự"
              minLength={8}
              maxLength={72}
              required
            />
          </FormField>
          <FormField label="Xác nhận mật khẩu" htmlFor="confirm">
            <Input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              required
            />
          </FormField>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={close}>
              Hủy
            </Button>
            <Button disabled={pending}>Lưu mật khẩu</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
