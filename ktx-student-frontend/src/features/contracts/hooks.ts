import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { contractsApi } from '@/api/contracts'
import { saveBlob } from '@/lib/download'
import type { Contract, ContractListParams } from '@/types'

export function useContracts(
  params: ContractListParams,
  enabled = true,
  refetchInterval: number | false = false,
) {
  return useQuery({
    queryKey: ['contracts', params],
    queryFn: () => contractsApi.list(params),
    placeholderData: keepPreviousData,
    refetchInterval,
    enabled,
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
