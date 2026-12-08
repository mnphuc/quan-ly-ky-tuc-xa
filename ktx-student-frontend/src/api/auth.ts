import { apiClient, unwrap } from './client'
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '@/types'

export const authApi = {
  login: (payload: LoginRequest) =>
    unwrap<AuthResponse>(apiClient.post('/auth/login', payload)),
  register: (payload: RegisterRequest) =>
    unwrap<User>(apiClient.post('/auth/register', payload)),
  me: () => unwrap<User>(apiClient.get('/auth/me')),
}
