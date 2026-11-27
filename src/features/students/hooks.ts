import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/api/client'
import { studentsApi } from '@/api/students'
import type { PageParams, StudentRequest } from '@/types'

export function useStudents(params: PageParams) {
  return useQuery({
    queryKey: ['students', params],
    queryFn: () => studentsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllStudents(enabled = true) {
  return useQuery({
    queryKey: ['students', 'all'],
    queryFn: () => studentsApi.list({ page: 0, size: 1000 }),
    select: (data) => data.content,
    enabled,
  })
}

export function useSaveStudent(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: StudentRequest }) =>
      id ? studentsApi.update(id, payload) : studentsApi.create(payload),
    onSuccess: (_, variables) => {
      toast.success(
        variables.id ? 'Cập nhật sinh viên thành công' : 'Thêm sinh viên thành công',
      )
      queryClient.invalidateQueries({ queryKey: ['students'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}

export function useDeleteStudent(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => studentsApi.remove(id),
    onSuccess: () => {
      toast.success('Đã xóa sinh viên')
      queryClient.invalidateQueries({ queryKey: ['students'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}
