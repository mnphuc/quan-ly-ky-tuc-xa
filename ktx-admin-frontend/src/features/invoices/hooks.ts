import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/api/client'
import { invoicesApi } from '@/api/invoices'
import { utilityReadingsApi } from '@/api/utilityReadings'
import { MAX_PAGE_SIZE } from '@/lib/constants'
import type {
  GenerateInvoiceRequest,
  InvoiceListParams,
  UtilityReadingRequest,
} from '@/types'

export type GenerateInvoiceInput = GenerateInvoiceRequest &
  Pick<
    UtilityReadingRequest,
    'roomId' | 'electricityOld' | 'electricityNew' | 'waterOld' | 'waterNew'
  >

export function useInvoices(params: InvoiceListParams, enabled = true) {
  return useQuery({
    queryKey: ['invoices', params],
    queryFn: () => invoicesApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useAllInvoices(enabled = true) {
  return useQuery({
    queryKey: ['invoices', 'all'],
    queryFn: () => invoicesApi.list({ page: 0, size: MAX_PAGE_SIZE }),
    select: (data) => data.content,
    enabled,
  })
}

export function useRoomReadings(roomId: number | undefined) {
  return useQuery({
    queryKey: ['utility-readings', roomId],
    queryFn: () => utilityReadingsApi.listByRoom(roomId as number),
    enabled: roomId !== undefined,
  })
}

export function useSaveReading(onDone: () => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: utilityReadingsApi.save,
    onSuccess: (_, reading) => {
      toast.success('Đã lưu chỉ số điện nước')
      void client.invalidateQueries({ queryKey: ['utility-readings', reading.roomId] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}

export function useGenerateInvoice(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      contractId,
      month,
      year,
      ...reading
    }: GenerateInvoiceInput) => {
      return invoicesApi.generate({ contractId, month, year, reading: { ...reading, month, year } })
    },
    onSuccess: () => {
      toast.success('Tạo hóa đơn thành công')
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['utility-readings'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}

export function usePayInvoice(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => invoicesApi.pay(id),
    onSuccess: () => {
      toast.success('Thanh toán hóa đơn thành công')
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}
