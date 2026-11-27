import { apiClient, unwrap } from './client'
import type {
  Contract,
  ContractListParams,
  ContractRequest,
  PageResponse,
} from '@/types'

export const contractsApi = {
  list: (params?: ContractListParams) =>
    unwrap<PageResponse<Contract>>(apiClient.get('/contracts', { params })),
  get: (id: number) => unwrap<Contract>(apiClient.get(`/contracts/${id}`)),
  create: (payload: ContractRequest) =>
    unwrap<Contract>(apiClient.post('/contracts', payload)),
  approve: (id: number) =>
    unwrap<Contract>(apiClient.put(`/contracts/${id}/approve`)),
  terminate: (id: number) =>
    unwrap<Contract>(apiClient.put(`/contracts/${id}/terminate`)),
  expire: (id: number) =>
    unwrap<Contract>(apiClient.put(`/contracts/${id}/expire`)),
}
