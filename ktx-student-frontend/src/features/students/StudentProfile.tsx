import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { GENDER_LABELS } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import type { Student } from '@/types'

export function StudentProfile({ student }: { student: Student }) {
  const fields = [
    ['Mã sinh viên', student.studentCode],
    ['Họ và tên', student.fullName],
    ['Ngày sinh', student.dateOfBirth && formatDate(student.dateOfBirth)],
    ['Giới tính', GENDER_LABELS[student.gender]],
    ['Khoa', student.faculty],
    ['Lớp', student.className],
    ['Email', student.email],
    ['Điện thoại', student.phone],
    ['Quê quán', student.hometown],
  ]

  return (
    <Card className="sm:col-span-2">
      <CardHeader>
        <CardTitle>
          <h2>Hồ sơ của tôi</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
          {fields.map(([label, value]) => (
            <div key={label} className="min-w-0 space-y-1">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium wrap-anywhere">{value || 'Chưa cập nhật'}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
