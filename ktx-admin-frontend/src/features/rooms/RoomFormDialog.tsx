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
import { ROOM_STATUS_LABELS, ROOM_TYPE_LABELS } from '@/lib/constants'
import type { Building, Room } from '@/types'
import { useSaveRoom } from './hooks'

const schema = z.object({
  buildingId: z.string().min(1, 'Vui lòng chọn tòa nhà'),
  roomNumber: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập số phòng')
    .max(20, 'Số phòng tối đa 20 ký tự'),
  floor: z
    .number({ error: 'Vui lòng nhập tầng' })
    .int('Tầng phải là số nguyên')
    .min(0, 'Tầng tối thiểu là 0'),
  roomType: z.enum(['STANDARD', 'SERVICE', 'VIP'], {
    error: 'Vui lòng chọn loại phòng',
  }),
  capacity: z
    .number({ error: 'Vui lòng nhập sức chứa' })
    .int('Sức chứa phải là số nguyên')
    .min(1, 'Sức chứa tối thiểu là 1'),
  pricePerMonth: z
    .number({ error: 'Vui lòng nhập giá phòng' })
    .min(0, 'Giá phòng không hợp lệ'),
  status: z.enum(['AVAILABLE', 'FULL', 'MAINTENANCE']),
})

type FormValues = z.infer<typeof schema>

const roomTypeOptions = Object.entries(ROOM_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
)

const statusOptions = Object.entries(ROOM_STATUS_LABELS).map(
  ([value, label]) => ({ value, label }),
)

function RoomForm({
  room,
  buildings,
  onClose,
}: {
  room: Room | null
  buildings: Building[]
  onClose: () => void
}) {
  const mutation = useSaveRoom(onClose)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      buildingId: room ? String(room.buildingId) : '',
      roomNumber: room?.roomNumber ?? '',
      floor: room?.floor ?? 1,
      roomType: room?.roomType,
      capacity: room?.capacity ?? 4,
      pricePerMonth: room?.pricePerMonth ?? 0,
      status: room?.status ?? 'AVAILABLE',
    },
  })

  const buildingOptions = buildings.map((building) => ({
    value: String(building.id),
    label: `${building.code} - ${building.name}`,
  }))

  const onSubmit = handleSubmit((values) =>
    mutation.mutate({
      id: room?.id,
      payload: {
        ...values,
        buildingId: Number(values.buildingId),
        status: room ? values.status : undefined,
      },
    }),
  )

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Tòa nhà"
          htmlFor="buildingId"
          error={errors.buildingId?.message}
        >
          <Controller
            control={control}
            name="buildingId"
            render={({ field }) => (
              <SelectInput
                id="buildingId"
                value={field.value}
                onChange={field.onChange}
                options={buildingOptions}
                placeholder="Chọn tòa nhà"
              />
            )}
          />
        </FormField>
        <FormField
          label="Số phòng"
          htmlFor="roomNumber"
          error={errors.roomNumber?.message}
        >
          <Input id="roomNumber" {...register('roomNumber')} />
        </FormField>
        <FormField label="Tầng" htmlFor="floor" error={errors.floor?.message}>
          <Input
            id="floor"
            type="number"
            min={0}
            {...register('floor', { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          label="Loại phòng"
          htmlFor="roomType"
          error={errors.roomType?.message}
        >
          <Controller
            control={control}
            name="roomType"
            render={({ field }) => (
              <SelectInput
                id="roomType"
                value={field.value ?? ''}
                onChange={field.onChange}
                options={roomTypeOptions}
                placeholder="Chọn loại phòng"
              />
            )}
          />
        </FormField>
        <FormField
          label="Sức chứa"
          htmlFor="capacity"
          error={errors.capacity?.message}
        >
          <Input
            id="capacity"
            type="number"
            min={1}
            {...register('capacity', { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          label="Giá thuê / tháng (VND)"
          htmlFor="pricePerMonth"
          error={errors.pricePerMonth?.message}
        >
          <Input
            id="pricePerMonth"
            type="number"
            min={0}
            step={1000}
            {...register('pricePerMonth', { valueAsNumber: true })}
          />
        </FormField>
        {room && (
          <FormField label="Trạng thái" htmlFor="status" error={errors.status?.message}>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <SelectInput
                  id="status"
                  value={field.value}
                  onChange={field.onChange}
                  options={statusOptions}
                />
              )}
            />
          </FormField>
        )}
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

interface RoomFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  room: Room | null
  buildings: Building[]
}

export function RoomFormDialog({
  open,
  onOpenChange,
  room,
  buildings,
}: RoomFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 [--dialog-p:--spacing(6)] sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{room ? 'Cập nhật phòng' : 'Thêm phòng'}</DialogTitle>
          <DialogDescription>Nhập thông tin phòng ở.</DialogDescription>
        </DialogHeader>
        <RoomForm
          room={room}
          buildings={buildings}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
