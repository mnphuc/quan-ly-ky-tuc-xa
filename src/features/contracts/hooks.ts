import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { contractsApi } from '@/api/contracts'
import type { ContractListParams } from '@/types'

export function useContracts(params: ContractListParams, enabled = true) {
  return useQuery({
    queryKey: ['contracts', params],
    queryFn: () => contractsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}
