import { apiClient, unwrap } from './client'
import type { AuthResponse, LoginRequest, User } from '@/types'

export const authApi = {
  login: (payload: LoginRequest) =>
    unwrap<AuthResponse>(apiClient.post('/auth/login', payload)),
  me: () => unwrap<User>(apiClient.get('/auth/me')),
}
