import { keepPreviousData, useQuery } from '@tanstack/react-query'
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
