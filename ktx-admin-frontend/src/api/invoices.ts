import { apiClient, unwrap } from './client'
import type {
  GenerateInvoiceRequest,
  Invoice,
  InvoiceListParams,
  PageResponse,
} from '@/types'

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
  get: (id: number) => unwrap<Invoice>(apiClient.get(`/invoices/${id}`)),
  generate: (payload: GenerateInvoiceRequest) =>
    unwrap<Invoice>(apiClient.post('/invoices/generate', payload)),
  pay: (id: number) => unwrap<Invoice>(apiClient.post(`/invoices/${id}/pay`)),
}
