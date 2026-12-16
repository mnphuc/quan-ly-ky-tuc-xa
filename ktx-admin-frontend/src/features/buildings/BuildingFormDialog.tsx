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
import { GENDER_RESTRICTION_LABELS } from '@/lib/constants'
import type { Building } from '@/types'
import { useSaveBuilding } from './hooks'

const schema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mã tòa nhà')
    .max(20, 'Mã tòa nhà tối đa 20 ký tự'),
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên tòa nhà')
    .max(100, 'Tên tòa nhà tối đa 100 ký tự'),
  genderRestriction: z.enum(['MALE', 'FEMALE', 'ANY'], {
    error: 'Vui lòng chọn đối tượng',
  }),
  floors: z
    .number({ error: 'Vui lòng nhập số tầng' })
    .int('Số tầng phải là số nguyên')
    .min(1, 'Số tầng tối thiểu là 1'),
  description: z.string().trim().max(500, 'Mô tả tối đa 500 ký tự'),
})

type FormValues = z.infer<typeof schema>

const genderOptions = Object.entries(GENDER_RESTRICTION_LABELS).map(
  ([value, label]) => ({ value, label }),
)

function BuildingForm({
  building,
  onClose,
}: {
  building: Building | null
  onClose: () => void
}) {
  const mutation = useSaveBuilding(onClose)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      code: building?.code ?? '',
      name: building?.name ?? '',
      genderRestriction: building?.genderRestriction ?? 'ANY',
      floors: building?.floors ?? 5,
      description: building?.description ?? '',
    },
  })

  const onSubmit = handleSubmit((values) =>
    mutation.mutate({ id: building?.id, payload: values }),
  )

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <FormField label="Mã tòa nhà" htmlFor="code" error={errors.code?.message}>
          <Input id="code" {...register('code')} />
        </FormField>
        <FormField label="Tên tòa nhà" htmlFor="name" error={errors.name?.message}>
          <Input id="name" {...register('name')} />
        </FormField>
        <FormField
          label="Đối tượng"
          htmlFor="genderRestriction"
          error={errors.genderRestriction?.message}
        >
          <Controller
            control={control}
            name="genderRestriction"
            render={({ field }) => (
              <SelectInput
                id="genderRestriction"
                value={field.value ?? ''}
                onChange={field.onChange}
                options={genderOptions}
                placeholder="Chọn đối tượng"
              />
            )}
          />
        </FormField>
        <FormField label="Số tầng" htmlFor="floors" error={errors.floors?.message}>
          <Input
            id="floors"
            type="number"
            min={1}
            {...register('floors', { valueAsNumber: true })}
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField
            label="Mô tả"
            htmlFor="description"
            error={errors.description?.message}
          >
            <Input id="description" {...register('description')} />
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

interface BuildingFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  building: Building | null
}

export function BuildingFormDialog({
  open,
  onOpenChange,
  building,
}: BuildingFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 [--dialog-p:--spacing(6)] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{building ? 'Cập nhật tòa nhà' : 'Thêm tòa nhà'}</DialogTitle>
          <DialogDescription>
            Nhập thông tin tòa nhà ký túc xá.
          </DialogDescription>
        </DialogHeader>
        <BuildingForm building={building} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
