import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/api/client'
import { contractsApi } from '@/api/contracts'
import { MAX_PAGE_SIZE } from '@/lib/constants'
import type { ContractListParams, ContractRequest } from '@/types'

export function useContracts(params: ContractListParams, enabled = true) {
  return useQuery({
    queryKey: ['contracts', params],
    queryFn: () => contractsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useActiveContracts(enabled = true) {
  return useQuery({
    queryKey: ['contracts', 'active'],
    queryFn: () =>
      contractsApi.list({ status: 'ACTIVE', page: 0, size: MAX_PAGE_SIZE }),
    select: (data) => data.content,
    enabled,
  })
}

function useContractMutationEffects() {
  const queryClient = useQueryClient()
  return {
    invalidate: () => {
      queryClient.invalidateQueries({ queryKey: ['contracts'] })
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  }
}

export function useCreateContract(onDone: () => void) {
  const { invalidate, onError } = useContractMutationEffects()
  return useMutation({
    mutationFn: (payload: ContractRequest) => contractsApi.create(payload),
    onSuccess: () => {
      toast.success('Tạo hợp đồng thành công')
      invalidate()
      onDone()
    },
    onError,
  })
}

export function useApproveContract(onDone: () => void) {
  const { invalidate, onError } = useContractMutationEffects()
  return useMutation({
    mutationFn: (id: number) => contractsApi.approve(id),
    onSuccess: () => {
      toast.success('Đã duyệt hợp đồng')
      invalidate()
      onDone()
    },
    onError,
  })
}

export function useTerminateContract(onDone: () => void) {
  const { invalidate, onError } = useContractMutationEffects()
  return useMutation({
    mutationFn: (id: number) => contractsApi.terminate(id),
    onSuccess: () => {
      toast.success('Đã chấm dứt hợp đồng')
      invalidate()
      onDone()
    },
    onError,
  })
}
