export type Role = 'ADMIN' | 'MANAGER' | 'STUDENT'

export type Gender = 'MALE' | 'FEMALE' | 'OTHER'

export type ContractStatus = 'PENDING' | 'ACTIVE' | 'TERMINATED' | 'EXPIRED'

export type InvoiceStatus = 'UNPAID' | 'PAID' | 'OVERDUE'

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  errors?: Record<string, string>
  timestamp?: string
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

export interface PageParams {
  page?: number
  size?: number
}

export interface ContractListParams extends PageParams {
  studentId?: number
  roomId?: number
  status?: ContractStatus
}

export interface InvoiceListParams extends PageParams {
  contractId?: number
  studentId?: number
  roomId?: number
  status?: InvoiceStatus
  month?: number
  year?: number
}

export interface User {
  id: number
  username: string
  fullName: string
  email: string
  role: Role
  enabled: boolean
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  password: string
  fullName: string
  email: string
  studentCode: string
  gender: Gender
  dateOfBirth?: string
  phone?: string
  faculty?: string
  className?: string
  hometown?: string
}

export interface AuthResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: User
}

export interface Student {
  id: number
  userId: number | null
  studentCode: string
  fullName: string
  gender: Gender
  dateOfBirth: string | null
  phone: string | null
  email: string | null
  faculty: string | null
  className: string | null
  hometown: string | null
}

export interface Contract {
  id: number
  contractCode: string
  studentId: number
  studentCode?: string | null
  studentName?: string | null
  roomId: number
  roomNumber?: string | null
  buildingName?: string | null
  startDate: string
  endDate: string
  actualEndDate?: string | null
  monthlyFee: number
  deposit: number
  status: ContractStatus
  signedFileName?: string | null
  signedFileSize?: number | null
  signedUploadedAt?: string | null
}

export interface Invoice {
  id: number
  invoiceCode: string
  contractId: number
  roomId: number
  roomNumber?: string | null
  buildingName?: string | null
  studentId: number
  studentCode?: string | null
  studentName?: string | null
  month: number
  year: number
  roomFee: number
  electricityFee: number
  waterFee: number
  serviceFee: number
  sharedBy?: number | null
  daysStayed?: number | null
  periodDays?: number | null
  totalAmount: number
  status: InvoiceStatus
  dueDate: string
  paidAt: string | null
}
