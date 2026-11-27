import { isNotFoundError } from '@/api/client'
import { Card, CardContent } from '@/components/ui/card'

export function StudentProfileNotice({ error }: { error: unknown }) {
  const message = isNotFoundError(error)
    ? 'Tài khoản của bạn chưa được liên kết với hồ sơ sinh viên. Vui lòng liên hệ ban quản lý ký túc xá để được cập nhật.'
    : 'Không thể tải thông tin sinh viên. Vui lòng thử lại sau.'
  return (
    <Card>
      <CardContent className="py-10 text-center text-muted-foreground">
        {message}
      </CardContent>
    </Card>
  )
}
