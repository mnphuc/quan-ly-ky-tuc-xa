import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/api/client'
import { studentsApi } from '@/api/students'
import { saveBlob } from '@/lib/download'
import type { StudentListParams, StudentRequest } from '@/types'

export function useStudents(params: StudentListParams) {
  return useQuery({
    queryKey: ['students', params],
    queryFn: () => studentsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useSaveStudent(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: StudentRequest }) =>
      id ? studentsApi.update(id, payload) : studentsApi.create(payload),
    onSuccess: (_, variables) => {
      toast.success(
        variables.id
          ? 'Cập nhật sinh viên thành công'
          : 'Thêm sinh viên thành công. Quản trị viên cấp mã đặt mật khẩu tại mục Người dùng.',
      )
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}

export function useImportStudents() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => studentsApi.importExcel(file),
    onSuccess: (result) => {
      if (result.successCount > 0) {
        toast.success(`Đã nhập ${result.successCount} sinh viên`)
        queryClient.invalidateQueries({ queryKey: ['students'] })
        queryClient.invalidateQueries({ queryKey: ['users'] })
      }
      if (result.failedCount > 0) {
        toast.warning(`${result.failedCount} dòng không hợp lệ`)
      }
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}

export function useDownloadImportTemplate() {
  return useMutation({
    mutationFn: () => studentsApi.downloadImportTemplate(),
    onSuccess: (blob) => saveBlob(blob, 'mau-import-sinh-vien.xlsx'),
    onError: () => toast.error('Không tải được file mẫu'),
  })
}

export function useDeleteStudent(onDone: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => studentsApi.remove(id),
    onSuccess: () => {
      toast.success('Đã xóa sinh viên')
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      onDone()
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}
