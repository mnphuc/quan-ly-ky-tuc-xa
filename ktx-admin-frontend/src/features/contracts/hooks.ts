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
import { saveBlob } from '@/lib/download'
import type { Contract, ContractListParams, ContractRequest } from '@/types'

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

export function useContract(id: number | undefined) {
  return useQuery({
    queryKey: ['contracts', 'detail', id],
    queryFn: () => contractsApi.get(id as number),
    enabled: id !== undefined && !Number.isNaN(id),
  })
}

export function useUploadSignedContract(onDone: () => void) {
  const { invalidate, onError } = useContractMutationEffects()
  return useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) =>
      contractsApi.uploadSigned(id, file),
    onSuccess: () => {
      toast.success('Đã tải lên bản hợp đồng đã ký')
      invalidate()
      onDone()
    },
    onError,
  })
}

export function useRemoveSignedContract(onDone: () => void) {
  const { invalidate, onError } = useContractMutationEffects()
  return useMutation({
    mutationFn: (id: number) => contractsApi.removeSigned(id),
    onSuccess: () => {
      toast.success('Đã xóa bản hợp đồng đã ký')
      invalidate()
      onDone()
    },
    onError,
  })
}

export function useDownloadSignedContract() {
  return useMutation({
    mutationFn: async (contract: Contract) => ({
      blob: await contractsApi.downloadSigned(contract.id),
      fileName: contract.signedFileName ?? `${contract.contractCode}.docx`,
    }),
    onSuccess: ({ blob, fileName }) => saveBlob(blob, fileName),
    onError: () => toast.error('Không tải được bản hợp đồng đã ký'),
  })
}
