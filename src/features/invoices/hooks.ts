import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/api/client'
import { invoicesApi } from '@/api/invoices'
import type { InvoiceListParams } from '@/types'

export function useInvoices(params: InvoiceListParams, enabled = true) {
  return useQuery({
    queryKey: ['invoices', params],
    queryFn: () => invoicesApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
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
