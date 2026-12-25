import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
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
import type { Contract } from '@/types'
import { useGenerateInvoice, useRoomReadings } from './hooks'

const meterField = (label: string) =>
  z
    .number({ error: `Vui lòng nhập ${label}` })
    .min(0, `${label} không hợp lệ`)

const BILLABLE_STATUSES = new Set(['ACTIVE', 'EXPIRED'])

const isBillable = (contract: Contract) =>
  BILLABLE_STATUSES.has(contract.status) ||
  (contract.status === 'TERMINATED' && !!contract.actualEndDate)

const READING_FIELDS = [
  'electricityOld',
  'electricityNew',
  'waterOld',
  'waterNew',
] as const

const schema = z
  .object({
    contractId: z.string().min(1, 'Vui lòng chọn hợp đồng'),
    month: z
      .number({ error: 'Vui lòng nhập tháng' })
      .int()
      .min(1, 'Tháng từ 1 đến 12')
      .max(12, 'Tháng từ 1 đến 12'),
    year: z
      .number({ error: 'Vui lòng nhập năm' })
      .int()
      .min(2000, 'Năm không hợp lệ')
      .max(2100, 'Năm không hợp lệ'),
    electricityOld: meterField('chỉ số điện cũ'),
    electricityNew: meterField('chỉ số điện mới'),
    waterOld: meterField('chỉ số nước cũ'),
    waterNew: meterField('chỉ số nước mới'),
  })
  .refine((values) => values.electricityNew >= values.electricityOld, {
    path: ['electricityNew'],
    message: 'Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ',
  })
  .refine((values) => values.waterNew >= values.waterOld, {
    path: ['waterNew'],
    message: 'Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ',
  })

type FormValues = z.infer<typeof schema>

function getDefaultValues(): FormValues {
  const now = new Date()
  return {
    contractId: '',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    electricityOld: 0,
    electricityNew: 0,
    waterOld: 0,
    waterNew: 0,
  }
}

function InvoiceGenerateForm({
  contracts,
  contractOptions,
  onClose,
}: {
  contracts: Contract[]
  contractOptions: { value: string; label: string }[]
  onClose: () => void
}) {
  const mutation = useGenerateInvoice(onClose)
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getFieldState,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: getDefaultValues(),
  })

  const [selectedContractId, month, year] = useWatch({
    control,
    name: ['contractId', 'month', 'year'],
  })
  const roomId = contracts.find(
    (item) => item.id === Number(selectedContractId),
  )?.roomId
  const readings = useRoomReadings(roomId)
  const periodReading = readings.data?.find(
    (item) => item.month === month && item.year === year,
  )
  const previousReading = readings.data?.find(
    (item) => item.year < year || (item.year === year && item.month < month),
  )

  useEffect(() => {
    if (!readings.data) return
    const prefill = periodReading
      ? periodReading
      : previousReading
        ? {
            electricityOld: previousReading.electricityNew,
            electricityNew: previousReading.electricityNew,
            waterOld: previousReading.waterNew,
            waterNew: previousReading.waterNew,
          }
        : null
    if (!prefill) return
    for (const field of READING_FIELDS) {
      if (!getFieldState(field).isDirty) {
        setValue(field, Number(prefill[field]))
      }
    }
  }, [readings.data, periodReading, previousReading, getFieldState, setValue])

  const onSubmit = handleSubmit((values) => {
    const contractId = Number(values.contractId)
    const contract = contracts.find((item) => item.id === contractId)
    if (!contract) return
    mutation.mutate({
      contractId,
      roomId: contract.roomId,
      month: values.month,
      year: values.year,
      electricityOld: values.electricityOld,
      electricityNew: values.electricityNew,
      waterOld: values.waterOld,
      waterNew: values.waterNew,
    })
  })

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FormField
            label="Hợp đồng"
            htmlFor="contractId"
            error={errors.contractId?.message}
          >
            <Controller
              control={control}
              name="contractId"
              render={({ field }) => (
                <SelectInput
                  id="contractId"
                  value={field.value}
                  onChange={field.onChange}
                  options={contractOptions}
                  placeholder="Chọn hợp đồng có thời gian lưu trú"
                />
              )}
            />
          </FormField>
        </div>
        <FormField label="Tháng" htmlFor="month" error={errors.month?.message}>
          <Input
            id="month"
            type="number"
            min={1}
            max={12}
            {...register('month', { valueAsNumber: true })}
          />
        </FormField>
        <FormField label="Năm" htmlFor="year" error={errors.year?.message}>
          <Input
            id="year"
            type="number"
            {...register('year', { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          label="Chỉ số điện cũ"
          htmlFor="electricityOld"
          error={errors.electricityOld?.message}
        >
          <Input
            id="electricityOld"
            type="number"
            min={0}
            step="any"
            {...register('electricityOld', { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          label="Chỉ số điện mới"
          htmlFor="electricityNew"
          error={errors.electricityNew?.message}
        >
          <Input
            id="electricityNew"
            type="number"
            min={0}
            step="any"
            {...register('electricityNew', { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          label="Chỉ số nước cũ"
          htmlFor="waterOld"
          error={errors.waterOld?.message}
        >
          <Input
            id="waterOld"
            type="number"
            min={0}
            step="any"
            {...register('waterOld', { valueAsNumber: true })}
          />
        </FormField>
        <FormField
          label="Chỉ số nước mới"
          htmlFor="waterNew"
          error={errors.waterNew?.message}
        >
          <Input
            id="waterNew"
            type="number"
            min={0}
            step="any"
            {...register('waterNew', { valueAsNumber: true })}
          />
        </FormField>
      </FieldGroup>
      {periodReading && (
        <p className="text-sm text-muted-foreground">
          Phòng đã có chỉ số điện nước kỳ {month}/{year}. Tiền điện nước được chia
          cho các sinh viên ở trong phòng theo số ngày ở trong kỳ này.
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Đang tạo...' : 'Tạo hóa đơn'}
        </Button>
      </DialogFooter>
    </form>
  )
}

interface InvoiceGenerateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contracts: Contract[]
  getContractLabel: (contract: Contract) => string
}

export function InvoiceGenerateDialog({
  open,
  onOpenChange,
  contracts,
  getContractLabel,
}: InvoiceGenerateDialogProps) {
  const billableContracts = contracts.filter(isBillable)
  const contractOptions = billableContracts.map((contract) => ({
      value: String(contract.id),
      label: getContractLabel(contract),
    }))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 [--dialog-p:--spacing(6)] sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Tạo hóa đơn</DialogTitle>
          <DialogDescription>
            Nhập chỉ số điện nước của phòng để hệ thống lưu chỉ số và tính tiền hàng tháng.
            Tiền điện được tính bậc thang theo định mức 4 người một hộ, rồi chia cho
            các sinh viên theo số ngày ở trong kỳ. Khi chuyển phòng, lập riêng hóa đơn cho từng phòng đã ở.
          </DialogDescription>
        </DialogHeader>
        <InvoiceGenerateForm
          contracts={billableContracts}
          contractOptions={contractOptions}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
