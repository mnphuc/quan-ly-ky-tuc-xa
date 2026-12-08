import { apiClient, unwrap } from './client'
import type { Invoice, InvoiceListParams, PageResponse } from '@/types'

export const invoicesApi = {
  list: (params?: InvoiceListParams) =>
    unwrap<PageResponse<Invoice>>(apiClient.get('/invoices', { params })),
  pay: (id: number) => unwrap<Invoice>(apiClient.post(`/invoices/${id}/pay`)),
}
