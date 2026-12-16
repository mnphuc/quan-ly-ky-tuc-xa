import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate } from 'react-router'
import { Building } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { authApi } from '@/api/auth'
import { getErrorMessage } from '@/api/client'
import { FormField } from '@/components/common/FormField'
import { SelectInput } from '@/components/common/SelectInput'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'
import { GENDER_LABELS } from '@/lib/constants'

const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message)

const schema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Tên đăng nhập tối thiểu 3 ký tự')
      .max(50, 'Tên đăng nhập tối đa 50 ký tự'),
    password: z
      .string()
      .min(6, 'Mật khẩu tối thiểu 6 ký tự')
      .max(100, 'Mật khẩu tối đa 100 ký tự'),
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu'),
    fullName: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập họ tên')
      .max(100, 'Họ tên tối đa 100 ký tự'),
    email: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập email')
      .max(100, 'Email tối đa 100 ký tự')
      .pipe(z.email('Email không hợp lệ')),
    studentCode: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập mã sinh viên')
      .max(30, 'Mã sinh viên tối đa 30 ký tự'),
    gender: z.enum(['MALE', 'FEMALE', 'OTHER'], {
      error: 'Vui lòng chọn giới tính',
    }),
    dateOfBirth: z
      .string()
      .refine(
        (value) => !value || value < new Date().toLocaleDateString('en-CA'),
        'Ngày sinh phải ở trong quá khứ',
      ),
    phone: z
      .string()
      .trim()
      .refine(
        (value) => !value || /^(\+84|0)\d{9,10}$/.test(value),
        'Số điện thoại không hợp lệ',
      ),
    faculty: optionalText(100, 'Khoa tối đa 100 ký tự'),
    className: optionalText(50, 'Lớp tối đa 50 ký tự'),
    hometown: optionalText(150, 'Quê quán tối đa 150 ký tự'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  })

type FormValues = z.infer<typeof schema>

const genderOptions = Object.entries(GENDER_LABELS).map(([value, label]) => ({
  value,
  label,
}))

export default function RegisterPage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      username: '',
      password: '',
      confirmPassword: '',
      fullName: '',
      email: '',
      studentCode: '',
      gender: undefined,
      dateOfBirth: '',
      phone: '',
      faculty: '',
      className: '',
      hometown: '',
    },
  })

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      await authApi.register({
        username: values.username,
        password: values.password,
        fullName: values.fullName,
        email: values.email,
        studentCode: values.studentCode,
        gender: values.gender,
        dateOfBirth: values.dateOfBirth || undefined,
        phone: values.phone || undefined,
        faculty: values.faculty || undefined,
        className: values.className || undefined,
        hometown: values.hometown || undefined,
      })
      toast.success('Đăng ký thành công, vui lòng đăng nhập')
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(getErrorMessage(error, 'Đăng ký thất bại'))
    }
  })

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="justify-items-center gap-3 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Building className="size-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-2xl">Đăng ký</CardTitle>
            <CardDescription>
              Tạo tài khoản sinh viên cho hệ thống quản lý ký túc xá PTIT
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-6">
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Tên đăng nhập"
                htmlFor="username"
                error={errors.username?.message}
              >
                <Input
                  id="username"
                  autoComplete="username"
                  autoFocus
                  {...register('username')}
                />
              </FormField>
              <FormField
                label="Email"
                htmlFor="email"
                error={errors.email?.message}
              >
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                />
              </FormField>
              <FormField
                label="Mật khẩu"
                htmlFor="password"
                error={errors.password?.message}
              >
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  {...register('password')}
                />
              </FormField>
              <FormField
                label="Nhập lại mật khẩu"
                htmlFor="confirmPassword"
                error={errors.confirmPassword?.message}
              >
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  {...register('confirmPassword')}
                />
              </FormField>
              <FormField
                label="Họ và tên"
                htmlFor="fullName"
                error={errors.fullName?.message}
              >
                <Input
                  id="fullName"
                  autoComplete="name"
                  {...register('fullName')}
                />
              </FormField>
              <FormField
                label="Mã sinh viên"
                htmlFor="studentCode"
                error={errors.studentCode?.message}
              >
                <Input id="studentCode" {...register('studentCode')} />
              </FormField>
              <FormField
                label="Giới tính"
                htmlFor="gender"
                error={errors.gender?.message}
              >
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
                <Input
                  id="dateOfBirth"
                  type="date"
                  {...register('dateOfBirth')}
                />
              </FormField>
              <FormField
                label="Số điện thoại"
                htmlFor="phone"
                error={errors.phone?.message}
              >
                <Input id="phone" autoComplete="tel" {...register('phone')} />
              </FormField>
              <FormField
                label="Khoa"
                htmlFor="faculty"
                error={errors.faculty?.message}
              >
                <Input id="faculty" {...register('faculty')} />
              </FormField>
              <FormField
                label="Lớp"
                htmlFor="className"
                error={errors.className?.message}
              >
                <Input id="className" {...register('className')} />
              </FormField>
              <FormField
                label="Quê quán"
                htmlFor="hometown"
                error={errors.hometown?.message}
              >
                <Input id="hometown" {...register('hometown')} />
              </FormField>
            </FieldGroup>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Đang đăng ký...' : 'Đăng ký'}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Đã có tài khoản?{' '}
              <Link
                to="/login"
                className="font-medium text-primary hover:underline"
              >
                Đăng nhập
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
