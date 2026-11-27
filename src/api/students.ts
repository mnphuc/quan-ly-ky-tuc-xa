import { apiClient, unwrap } from './client'
import type { PageParams, PageResponse, Student, StudentRequest } from '@/types'

export const studentsApi = {
  list: (params?: PageParams) =>
    unwrap<PageResponse<Student>>(apiClient.get('/students', { params })),
  get: (id: number) => unwrap<Student>(apiClient.get(`/students/${id}`)),
  create: (payload: StudentRequest) =>
    unwrap<Student>(apiClient.post('/students', payload)),
  update: (id: number, payload: StudentRequest) =>
    unwrap<Student>(apiClient.put(`/students/${id}`, payload)),
  remove: (id: number) => unwrap<null>(apiClient.delete(`/students/${id}`)),
}
