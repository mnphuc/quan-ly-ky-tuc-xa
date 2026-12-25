import axios, { AxiosError } from 'axios'
import { TOKEN_KEY, USER_KEY } from '@/lib/constants'
import type { ApiResponse } from '@/types'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api',
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      const loginPath = `${import.meta.env.BASE_URL}login`
      if (window.location.pathname !== loginPath) {
        window.location.assign(loginPath)
      }
    }
    return Promise.reject(error)
  },
)

export async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>) {
  const response = await request
  return response.data.data
}

export function isNotFoundError(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 404
}

export function getErrorMessage(error: unknown, fallback = 'Đã có lỗi xảy ra') {
  if (axios.isAxiosError<Partial<ApiResponse<unknown>>>(error)) {
    const data = error.response?.data
    const details = data?.errors ? Object.values(data.errors).join(', ') : ''
    const message = data?.message ?? error.message ?? fallback
    return details ? `${message}: ${details}` : message
  }
  if (error instanceof Error) return error.message
  return fallback
}
