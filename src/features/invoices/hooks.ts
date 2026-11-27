import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/api/client'
import { invoicesApi } from '@/api/invoices'
import type { GenerateInvoiceRequest, PageParams } from '@/types'

export function useInvoices(params: PageParams) {
  return useQuery({
    queryKey: ['invoices', params],
    queryFn: () => invoicesApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllInvoices(enabled = true) {
  return useQuery({
    queryKey: ['invoices', 'all'],
    queryFn: () => invoicesApi.list({ page: 0, size: 1000 }),
    select: (data) => data.content,
    enabled,
  })
}

export function useGenerateInvoice(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: GenerateInvoiceRequest) => invoicesApi.generate(payload),
    onSuccess: () => {
      toast.success('Tạo hóa đơn thành công')
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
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
