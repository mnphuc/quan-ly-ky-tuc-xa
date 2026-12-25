import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FormField } from '@/components/common/FormField'
import { SelectInput } from '@/components/common/SelectInput'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { Contract } from '@/types'
import { useGenerateInvoice, useInvoices, useRoomReadings, useSaveReading } from './hooks'

const meterField = (label: string) =>
  z.number({ error: `Vui lòng nhập ${label}` }).min(0, `${label} không hợp lệ`)

const READING_FIELDS = [
  ['electricityOld', 'Chỉ số điện cũ'],
  ['electricityNew', 'Chỉ số điện mới'],
  ['waterOld', 'Chỉ số nước cũ'],
  ['waterNew', 'Chỉ số nước mới'],
] as const

const schema = (standalone: boolean) =>
  z
    .object({
      contractId: z.string().min(standalone ? 0 : 1, 'Vui lòng chọn hợp đồng'),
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

type FormValues = z.infer<ReturnType<typeof schema>>

function getDefaultValues(): FormValues {
  const [year, month] = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
  })
    .format(new Date())
    .split('-')
    .map(Number)
  return {
    contractId: '',
    month,
    year,
    electricityOld: 0,
    electricityNew: 0,
    waterOld: 0,
    waterNew: 0,
  }
}

type BillingFormProps = { onClose: () => void } & (
  | { roomId: number }
  | { contracts: Contract[]; contractOptions: { value: string; label: string }[] }
)

export function BillingForm(props: BillingFormProps) {
  const { onClose } = props
  const standalone = 'roomId' in props
  const generate = useGenerateInvoice(onClose)
  const save = useSaveReading(onClose)
  const pending = generate.isPending || save.isPending
  const {
    register,
    control,
    handleSubmit,
    setValue,
    resetField,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema(standalone)),
    defaultValues: getDefaultValues(),
  })

  const [selectedContractId, month, year] = useWatch({
    control,
    name: ['contractId', 'month', 'year'],
  })
  const roomId = standalone
    ? props.roomId
    : props.contracts.find((item) => item.id === Number(selectedContractId))?.roomId
  const readings = useRoomReadings(roomId)
  const periodReading = readings.data?.find((item) => item.month === month && item.year === year)
  const previous = readings.data?.find(
    (item) => item.year * 12 + item.month === year * 12 + month - 1,
  )
  const checkLock = standalone && !!periodReading
  const issued = useInvoices({ roomId, month, year, size: 1 }, checkLock)
  const locked = checkLock && !issued.isPlaceholderData && !!issued.data?.totalElements
  const checking =
    readings.isLoading || (checkLock && (issued.isLoading || issued.isPlaceholderData))
  const failed = readings.isError || (checkLock && issued.isError)
  const disabled = pending || locked || checking || failed

  useEffect(() => {
    for (const [field] of READING_FIELDS) {
      const initial = field.startsWith('electricity')
        ? previous?.electricityNew
        : previous?.waterNew
      resetField(field, { defaultValue: periodReading?.[field] ?? initial ?? 0 })
    }
  }, [roomId, month, year, periodReading, previous, resetField])

  const onSubmit = handleSubmit(({ contractId, ...values }) => {
    if (!roomId || disabled) return
    if (standalone) save.mutate({ roomId, ...values })
    else generate.mutate({ contractId: Number(contractId), roomId, ...values })
  })

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        {!standalone && (
          <div className="sm:col-span-2">
            <FormField label="Hợp đồng" htmlFor="contractId" error={errors.contractId?.message}>
              <Controller
                control={control}
                name="contractId"
                render={({ field }) => (
                  <SelectInput
                    id="contractId"
                    value={field.value}
                    onChange={field.onChange}
                    options={props.contractOptions}
                    placeholder="Chọn hợp đồng có thời gian lưu trú"
                  />
                )}
              />
            </FormField>
          </div>
        )}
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
          <Input id="year" type="number" {...register('year', { valueAsNumber: true })} />
        </FormField>
        {READING_FIELDS.map(([field, label]) => (
          <FormField key={field} label={label} htmlFor={field} error={errors[field]?.message}>
            <Input
              id={field}
              type="number"
              min={0}
              step="0.01"
              readOnly={disabled}
              {...register(field, { valueAsNumber: true })}
            />
          </FormField>
        ))}
      </FieldGroup>
      {failed ? (
        <div role="alert" className="flex items-center gap-2 text-sm text-destructive">
          Không thể kiểm tra chỉ số của phòng.
          <Button
            type="button"
            variant="outline"
            onClick={() => (readings.isError ? void readings.refetch() : void issued.refetch())}
          >
            Thử lại
          </Button>
        </div>
      ) : locked ? (
        <p className="text-sm">Kỳ này đã lập hóa đơn. Chỉ số điện nước đã khóa.</p>
      ) : (
        periodReading && (
          <p className="text-sm text-muted-foreground">
            Phòng đã có chỉ số điện nước kỳ {month}/{year}.
            {standalone && ' Lưu sẽ cập nhật chỉ số của kỳ này.'}
          </p>
        )
      )}
      {standalone && !!readings.data?.length && (
        <div className="max-h-44 overflow-auto rounded-md border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-left">
              <tr>
                <th className="p-2">Kỳ đã ghi</th>
                <th>Điện (kWh)</th>
                <th>Nước (m³)</th>
              </tr>
            </thead>
            <tbody>
              {readings.data.map((item) => (
                <tr key={item.id} className="border-t">
                  <td>
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={() => {
                        setValue('month', item.month, { shouldValidate: true })
                        setValue('year', item.year, { shouldValidate: true })
                      }}
                    >
                      {item.month}/{item.year}
                    </Button>
                  </td>
                  <td>
                    {item.electricityOld} → {item.electricityNew}
                  </td>
                  <td>
                    {item.waterOld} → {item.waterNew}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          {locked ? 'Đóng' : 'Hủy'}
        </Button>
        <Button type="submit" disabled={disabled}>
          {pending ? 'Đang lưu...' : standalone ? 'Lưu chỉ số' : 'Tạo hóa đơn'}
        </Button>
      </DialogFooter>
    </form>
  )
}
