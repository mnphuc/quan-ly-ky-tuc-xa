import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/api/client'
import { roomsApi } from '@/api/rooms'
import type { PageParams, RoomRequest } from '@/types'

export function useRooms(params: PageParams) {
  return useQuery({
    queryKey: ['rooms', params],
    queryFn: () => roomsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllRooms(enabled = true) {
  return useQuery({
    queryKey: ['rooms', 'all'],
    queryFn: () => roomsApi.list({ page: 0, size: 1000 }),
    select: (data) => data.content,
    enabled,
  })
}

export function useAvailableRooms(enabled = true) {
  return useQuery({
    queryKey: ['rooms', 'available'],
    queryFn: () => roomsApi.available(),
    enabled,
  })
}

export function useSaveRoom(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: RoomRequest }) =>
      id ? roomsApi.update(id, payload) : roomsApi.create(payload),
    onSuccess: (_, variables) => {
      toast.success(
        variables.id ? 'Cập nhật phòng thành công' : 'Thêm phòng thành công',
      )
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}

export function useDeleteRoom(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => roomsApi.remove(id),
    onSuccess: () => {
      toast.success('Đã xóa phòng')
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}
