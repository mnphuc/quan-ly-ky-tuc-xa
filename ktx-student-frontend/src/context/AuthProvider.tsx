import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { authApi } from '@/api/auth'
import { ALLOWED_ROLES, TOKEN_KEY, USER_KEY } from '@/lib/constants'
import type { LoginRequest, User } from '@/types'
import { AuthContext, type AuthContextValue } from './auth-context'

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    const user = raw ? (JSON.parse(raw) as User) : null
    return user && ALLOWED_ROLES.includes(user.role) ? user : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(readStoredUser)
  const [token, setToken] = useState<string | null>(() =>
    readStoredUser() ? localStorage.getItem(TOKEN_KEY) : null,
  )

  useEffect(() => {
    if (!token) return
    let active = true
    const clearSession = () => {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      setToken(null)
      setUser(null)
      queryClient.clear()
    }
    authApi
      .me()
      .then((freshUser) => {
        if (!active) return
        if (!ALLOWED_ROLES.includes(freshUser.role)) {
          clearSession()
          return
        }
        localStorage.setItem(USER_KEY, JSON.stringify(freshUser))
        setUser(freshUser)
      })
      .catch((error) => {
        const status = isAxiosError(error) ? error.response?.status : undefined
        if (active && (status === 403 || status === 404)) {
          clearSession()
        }
      })
    return () => {
      active = false
    }
  }, [token, queryClient])

  const login = useCallback(async (payload: LoginRequest) => {
    const result = await authApi.login(payload)
    if (!ALLOWED_ROLES.includes(result.user.role)) {
      throw new Error('Tài khoản không có quyền truy cập cổng sinh viên')
    }
    localStorage.setItem(TOKEN_KEY, result.accessToken)
    localStorage.setItem(USER_KEY, JSON.stringify(result.user))
    setToken(result.accessToken)
    setUser(result.user)
    return result.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      role: user?.role ?? null,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
    }),
    [user, token, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
