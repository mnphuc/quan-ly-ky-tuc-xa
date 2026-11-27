import { apiClient, unwrap } from './client'
import type {
  PageResponse,
  Student,
  StudentListParams,
  StudentRequest,
} from '@/types'

export const studentsApi = {
  list: (params?: StudentListParams) =>
    unwrap<PageResponse<Student>>(apiClient.get('/students', { params })),
  me: () => unwrap<Student>(apiClient.get('/students/me')),
  get: (id: number) => unwrap<Student>(apiClient.get(`/students/${id}`)),
  create: (payload: StudentRequest) =>
    unwrap<Student>(apiClient.post('/students', payload)),
  update: (id: number, payload: StudentRequest) =>
    unwrap<Student>(apiClient.put(`/students/${id}`, payload)),
  remove: (id: number) => unwrap<null>(apiClient.delete(`/students/${id}`)),
}
