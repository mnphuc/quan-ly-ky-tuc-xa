import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, isNotFoundError } from '@/api/client'
import { studentsApi } from '@/api/students'
import { MAX_PAGE_SIZE } from '@/lib/constants'
import type { StudentListParams, StudentRequest } from '@/types'

export function useStudents(params: StudentListParams) {
  return useQuery({
    queryKey: ['students', params],
    queryFn: () => studentsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllStudents(enabled = true) {
  return useQuery({
    queryKey: ['students', 'all'],
    queryFn: () => studentsApi.list({ page: 0, size: MAX_PAGE_SIZE }),
    select: (data) => data.content,
    enabled,
  })
}

export function useMyStudent(enabled = true) {
  return useQuery({
    queryKey: ['students', 'me'],
    queryFn: () => studentsApi.me(),
    retry: (failureCount, error) => !isNotFoundError(error) && failureCount < 2,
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
