import { createContext } from 'react'
import type { LoginRequest, Role, User } from '@/types'

export interface AuthContextValue {
  user: User | null
  token: string | null
  role: Role | null
  isAuthenticated: boolean
  isStaff: boolean
  login: (payload: LoginRequest) => Promise<User>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
