import { apiClient, unwrap } from './client'
import type { Invoice, InvoiceListParams, PageResponse } from '@/types'

interface InvoiceSummary {
  outstandingCount: number
  overdueCount: number
  outstandingAmount: number
  paidAmount: number
}

export const invoicesApi = {
  summary: () => unwrap<InvoiceSummary>(apiClient.get('/invoices/summary')),
  list: (params?: InvoiceListParams) =>
    unwrap<PageResponse<Invoice>>(apiClient.get('/invoices', { params })),
}
