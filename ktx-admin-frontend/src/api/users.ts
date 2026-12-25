import { apiClient, unwrap } from './client'
import type { PageParams, PageResponse, Role, User } from '@/types'

export type StaffRole = Exclude<Role, 'STUDENT'>
export interface NewStaff {
  username: string
  fullName: string
  email: string
  password: string
  role: StaffRole
}

export const usersApi = {
  list(params: PageParams & { keyword: string; role?: string; enabled?: boolean }) {
    return unwrap<PageResponse<User>>(apiClient.get('/auth/users', { params }))
  },
  create(payload: NewStaff) {
    return unwrap<User>(apiClient.post('/auth/users', payload))
  },
  update(id: number, payload: { role: StaffRole } | { enabled: boolean }) {
    return unwrap<User>(apiClient.patch(`/auth/users/${id}`, payload))
  },
}
