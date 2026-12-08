import { apiClient, unwrap } from './client'
import type {
  PageResponse,
  Student,
  StudentImportResult,
  StudentListParams,
  StudentRequest,
} from '@/types'

export const studentsApi = {
  list: (params?: StudentListParams) =>
    unwrap<PageResponse<Student>>(apiClient.get('/students', { params })),
  get: (id: number) => unwrap<Student>(apiClient.get(`/students/${id}`)),
  create: (payload: StudentRequest) =>
    unwrap<Student>(apiClient.post('/students', payload)),
  update: (id: number, payload: StudentRequest) =>
    unwrap<Student>(apiClient.put(`/students/${id}`, payload)),
  remove: (id: number) => unwrap<null>(apiClient.delete(`/students/${id}`)),
  importExcel: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return unwrap<StudentImportResult>(
      apiClient.post('/students/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }),
    )
  },
  downloadImportTemplate: async () => {
    const response = await apiClient.get<Blob>('/students/import/template', {
      responseType: 'blob',
    })
    return response.data
  },
}
