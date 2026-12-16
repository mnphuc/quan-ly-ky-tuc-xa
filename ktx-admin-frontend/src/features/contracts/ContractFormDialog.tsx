import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FormField } from '@/components/common/FormField'
import { SelectInput } from '@/components/common/SelectInput'
import { StudentSearchSelect } from '@/components/common/StudentSearchSelect'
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
import { formatCurrency } from '@/lib/format'
import type { Room } from '@/types'
import { useCreateContract } from './hooks'

function todayIso() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

const schema = z
  .object({
    studentId: z.string().min(1, 'Vui lòng chọn sinh viên'),
    roomId: z.string().min(1, 'Vui lòng chọn phòng'),
    startDate: z.string().min(1, 'Vui lòng chọn ngày bắt đầu'),
    endDate: z.string().min(1, 'Vui lòng chọn ngày kết thúc'),
    deposit: z
      .number({ error: 'Vui lòng nhập tiền đặt cọc' })
      .min(0, 'Tiền đặt cọc không hợp lệ'),
  })
  .refine((values) => !values.startDate || !values.endDate || values.endDate > values.startDate, {
    path: ['endDate'],
    message: 'Ngày kết thúc phải sau ngày bắt đầu',
  })
  .refine((values) => !values.endDate || values.endDate > todayIso(), {
    path: ['endDate'],
    message: 'Ngày kết thúc phải sau ngày hôm nay',
  })

type FormValues = z.infer<typeof schema>

function ContractForm({
  rooms,
  onClose,
}: {
  rooms: Room[]
  onClose: () => void
}) {
  const mutation = useCreateContract(onClose)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      studentId: '',
      roomId: '',
      startDate: '',
      endDate: '',
      deposit: 0,
    },
  })

  const roomOptions = rooms.map((room) => ({
    value: String(room.id),
    label: `${room.buildingName} - ${room.roomNumber} (${formatCurrency(room.pricePerMonth)}/tháng)`,
  }))

  const onSubmit = handleSubmit((values) =>
    mutation.mutate({
      studentId: Number(values.studentId),
      roomId: Number(values.roomId),
      startDate: values.startDate,
      endDate: values.endDate,
      deposit: values.deposit,
    }),
  )

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Sinh viên"
          htmlFor="studentId"
          error={errors.studentId?.message}
        >
          <Controller
            control={control}
            name="studentId"
            render={({ field }) => (
              <StudentSearchSelect
                id="studentId"
                value={field.value}
                onChange={(value) => field.onChange(value)}
                invalid={Boolean(errors.studentId)}
              />
            )}
          />
        </FormField>
        <FormField label="Phòng" htmlFor="roomId" error={errors.roomId?.message}>
          <Controller
            control={control}
            name="roomId"
            render={({ field }) => (
              <SelectInput
                id="roomId"
                value={field.value}
                onChange={field.onChange}
                options={roomOptions}
                placeholder="Chọn phòng còn chỗ"
              />
            )}
          />
        </FormField>
        <FormField
          label="Ngày bắt đầu"
          htmlFor="startDate"
          error={errors.startDate?.message}
        >
          <Input id="startDate" type="date" {...register('startDate')} />
        </FormField>
        <FormField
          label="Ngày kết thúc"
          htmlFor="endDate"
          error={errors.endDate?.message}
        >
          <Input id="endDate" type="date" {...register('endDate')} />
        </FormField>
        <div className="sm:col-span-2">
          <FormField
            label="Tiền đặt cọc (VND)"
            htmlFor="deposit"
            error={errors.deposit?.message}
          >
            <Input
              id="deposit"
              type="number"
              min={0}
              step={1000}
              {...register('deposit', { valueAsNumber: true })}
            />
          </FormField>
        </div>
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Đang lưu...' : 'Tạo hợp đồng'}
        </Button>
      </DialogFooter>
    </form>
  )
}

interface ContractFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  rooms: Room[]
}

export function ContractFormDialog({
  open,
  onOpenChange,
  rooms,
}: ContractFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 [--dialog-p:--spacing(6)] sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Tạo hợp đồng</DialogTitle>
          <DialogDescription>
            Chọn sinh viên, phòng và thời hạn hợp đồng.
          </DialogDescription>
        </DialogHeader>
        <ContractForm
          rooms={rooms}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
