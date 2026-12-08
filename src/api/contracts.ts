import { apiClient, unwrap } from './client'
import type { Contract, ContractListParams, PageResponse } from '@/types'

export const contractsApi = {
  list: (params?: ContractListParams) =>
    unwrap<PageResponse<Contract>>(apiClient.get('/contracts', { params })),
}
