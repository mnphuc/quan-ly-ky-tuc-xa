import { apiClient, unwrap } from './client'
import type { Contract, ContractListParams, PageResponse } from '@/types'

export const contractsApi = {
  list: (params?: ContractListParams) =>
    unwrap<PageResponse<Contract>>(apiClient.get('/contracts', { params })),
  downloadSigned: async (id: number) => {
    const response = await apiClient.get<Blob>(
      `/contracts/${id}/signed-document`,
      { responseType: 'blob' },
    )
    return response.data
  },
}
