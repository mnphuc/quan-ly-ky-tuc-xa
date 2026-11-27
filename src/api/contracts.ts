import { apiClient, unwrap } from './client'
import type { Contract, ContractRequest, PageParams, PageResponse } from '@/types'

export const contractsApi = {
  list: (params?: PageParams) =>
    unwrap<PageResponse<Contract>>(apiClient.get('/contracts', { params })),
  get: (id: number) => unwrap<Contract>(apiClient.get(`/contracts/${id}`)),
  create: (payload: ContractRequest) =>
    unwrap<Contract>(apiClient.post('/contracts', payload)),
  approve: (id: number) =>
    unwrap<Contract>(apiClient.put(`/contracts/${id}/approve`)),
  terminate: (id: number) =>
    unwrap<Contract>(apiClient.put(`/contracts/${id}/terminate`)),
}
