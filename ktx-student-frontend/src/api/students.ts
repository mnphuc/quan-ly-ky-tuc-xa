import { apiClient, unwrap } from './client'
import type { Student } from '@/types'

export const studentsApi = {
  me: () => unwrap<Student>(apiClient.get('/students/me')),
}
