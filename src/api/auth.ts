import { apiClient, unwrap } from './client'
import type { LoginRequest, LoginResponse, RegisterRequest, User } from '@/types'

export const authApi = {
  login: (payload: LoginRequest) =>
    unwrap<LoginResponse>(apiClient.post('/auth/login', payload)),
  register: (payload: RegisterRequest) =>
    unwrap<User>(apiClient.post('/auth/register', payload)),
  me: () => unwrap<User>(apiClient.get('/auth/me')),
}
