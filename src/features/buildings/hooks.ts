import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { buildingsApi } from '@/api/buildings'
import { getErrorMessage } from '@/api/client'
import { MAX_PAGE_SIZE } from '@/lib/constants'
import type { BuildingRequest, PageParams } from '@/types'

export function useBuildings(params: PageParams) {
  return useQuery({
    queryKey: ['buildings', params],
    queryFn: () => buildingsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllBuildings(enabled = true) {
  return useQuery({
    queryKey: ['buildings', 'all'],
    queryFn: () => buildingsApi.list({ page: 0, size: MAX_PAGE_SIZE }),
    select: (data) => data.content,
    enabled,
  })
}

export function useSaveBuilding(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: BuildingRequest }) =>
      id ? buildingsApi.update(id, payload) : buildingsApi.create(payload),
    onSuccess: (_, variables) => {
      toast.success(
        variables.id ? 'Cập nhật tòa nhà thành công' : 'Thêm tòa nhà thành công',
      )
      queryClient.invalidateQueries({ queryKey: ['buildings'] })
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}

export function useDeleteBuilding(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => buildingsApi.remove(id),
    onSuccess: () => {
      toast.success('Đã xóa tòa nhà')
      queryClient.invalidateQueries({ queryKey: ['buildings'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}
