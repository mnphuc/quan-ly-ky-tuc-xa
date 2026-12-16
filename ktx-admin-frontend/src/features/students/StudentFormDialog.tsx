import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FormField } from '@/components/common/FormField'
import { SelectInput } from '@/components/common/SelectInput'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { GENDER_LABELS } from '@/lib/constants'
import { toDateInput } from '@/lib/format'
import type { Student } from '@/types'
import { useSaveStudent } from './hooks'

const requiredFields = {
  studentCode: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mã sinh viên')
    .max(30, 'Mã sinh viên tối đa 30 ký tự'),
  fullName: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập họ tên')
    .max(100, 'Họ tên tối đa 100 ký tự'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], {
    error: 'Vui lòng chọn giới tính',
  }),
}

const isPastDate = (value: string) =>
  value < new Date().toLocaleDateString('en-CA')

const createSchema = z.object({
  ...requiredFields,
  dateOfBirth: z
    .string()
    .min(1, 'Vui lòng chọn ngày sinh')
    .refine(isPastDate, 'Ngày sinh phải ở trong quá khứ'),
  phone: z
    .string()
    .trim()
    .regex(/^(\+84|0)\d{9,10}$/, 'Số điện thoại không hợp lệ'),
  email: z.email('Email không hợp lệ').max(100, 'Email tối đa 100 ký tự'),
  faculty: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập khoa')
    .max(100, 'Khoa tối đa 100 ký tự'),
  className: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập lớp')
    .max(50, 'Lớp tối đa 50 ký tự'),
  hometown: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập quê quán')
    .max(150, 'Quê quán tối đa 150 ký tự'),
})

const updateSchema = z.object({
  ...requiredFields,
  dateOfBirth: z
    .string()
    .refine(
      (value) => value === '' || isPastDate(value),
      'Ngày sinh phải ở trong quá khứ',
    ),
  phone: z.string().trim().max(20, 'Số điện thoại tối đa 20 ký tự'),
  email: z.union([
    z.literal(''),
    z.email('Email không hợp lệ').max(100, 'Email tối đa 100 ký tự'),
  ]),
  faculty: z.string().trim().max(100, 'Khoa tối đa 100 ký tự'),
  className: z.string().trim().max(50, 'Lớp tối đa 50 ký tự'),
  hometown: z.string().trim().max(150, 'Quê quán tối đa 150 ký tự'),
})

type FormValues = z.infer<typeof createSchema>

const genderOptions = Object.entries(GENDER_LABELS).map(([value, label]) => ({
  value,
  label,
}))

interface StudentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  student: Student | null
}

function StudentForm({
  student,
  onClose,
}: {
  student: Student | null
  onClose: () => void
}) {
  const mutation = useSaveStudent(onClose)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(student ? updateSchema : createSchema),
    defaultValues: {
      studentCode: student?.studentCode ?? '',
      fullName: student?.fullName ?? '',
      gender: student?.gender,
      dateOfBirth: toDateInput(student?.dateOfBirth),
      phone: student?.phone ?? '',
      email: student?.email ?? '',
      faculty: student?.faculty ?? '',
      className: student?.className ?? '',
      hometown: student?.hometown ?? '',
    },
  })

  const onSubmit = handleSubmit((values) =>
    mutation.mutate({
      id: student?.id,
      payload: { ...values, dateOfBirth: values.dateOfBirth || null },
    }),
  )

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Mã sinh viên"
          htmlFor="studentCode"
          error={errors.studentCode?.message}
        >
          <Input id="studentCode" {...register('studentCode')} />
        </FormField>
        <FormField label="Họ và tên" htmlFor="fullName" error={errors.fullName?.message}>
          <Input id="fullName" {...register('fullName')} />
        </FormField>
        <FormField label="Giới tính" htmlFor="gender" error={errors.gender?.message}>
          <Controller
            control={control}
            name="gender"
            render={({ field }) => (
              <SelectInput
                id="gender"
                value={field.value ?? ''}
                onChange={field.onChange}
                options={genderOptions}
                placeholder="Chọn giới tính"
              />
            )}
          />
        </FormField>
        <FormField
          label="Ngày sinh"
          htmlFor="dateOfBirth"
          error={errors.dateOfBirth?.message}
        >
          <Input id="dateOfBirth" type="date" {...register('dateOfBirth')} />
        </FormField>
        <FormField label="Số điện thoại" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" {...register('phone')} />
        </FormField>
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" {...register('email')} />
        </FormField>
        <FormField label="Khoa" htmlFor="faculty" error={errors.faculty?.message}>
          <Input id="faculty" {...register('faculty')} />
        </FormField>
        <FormField label="Lớp" htmlFor="className" error={errors.className?.message}>
          <Input id="className" {...register('className')} />
        </FormField>
        <div className="sm:col-span-2">
          <FormField
            label="Quê quán"
            htmlFor="hometown"
            error={errors.hometown?.message}
          >
            <Input id="hometown" {...register('hometown')} />
          </FormField>
        </div>
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Đang lưu...' : 'Lưu'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function StudentFormDialog({
  open,
  onOpenChange,
  student,
}: StudentFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 [--dialog-p:--spacing(6)] sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {student ? 'Cập nhật sinh viên' : 'Thêm sinh viên'}
          </DialogTitle>
          <DialogDescription>
            {student
              ? 'Chỉnh sửa thông tin sinh viên bên dưới.'
              : 'Nhập đầy đủ thông tin sinh viên bên dưới.'}
          </DialogDescription>
        </DialogHeader>
        <StudentForm student={student} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
