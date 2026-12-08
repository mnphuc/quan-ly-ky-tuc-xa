export type Role = 'ADMIN' | 'MANAGER' | 'STUDENT'
export type Gender = 'MALE' | 'FEMALE' | 'OTHER'
export type GenderRestriction = 'MALE' | 'FEMALE' | 'ANY'
export type RoomType = 'STANDARD' | 'SERVICE' | 'VIP'
export type RoomStatus = 'AVAILABLE' | 'FULL' | 'MAINTENANCE'
export type ContractStatus = 'PENDING' | 'ACTIVE' | 'TERMINATED' | 'EXPIRED'
export type InvoiceStatus = 'UNPAID' | 'PAID' | 'OVERDUE'

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  errors?: Record<string, string>
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface User {
  id: number
  username: string
  fullName: string
  email: string
  role: Role
  enabled: boolean
}

export interface AuthResponse {
  accessToken: string
  user: User
}

export interface StudentRequest {
  studentCode: string
  fullName: string
  gender: Gender
  dateOfBirth?: string
  phone?: string
  email?: string
  faculty?: string
  className?: string
  hometown?: string
  userId?: number
}

export interface Student extends Omit<StudentRequest, 'userId'> {
  id: number
  userId: number | null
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

export interface BuildingRequest {
  code: string
  name: string
  genderRestriction: GenderRestriction
  floors: number
  description?: string
}

export interface Building extends BuildingRequest {
  id: number
}

export interface RoomRequest {
  buildingId: number
  roomNumber: string
  floor: number
  roomType: RoomType
  capacity: number
  pricePerMonth: number
  status?: RoomStatus
}

export interface Room extends RoomRequest {
  id: number
  buildingCode: string
  buildingName: string
  genderRestriction: GenderRestriction
  currentOccupancy: number
  status: RoomStatus
}

export interface ContractRequest {
  studentId: number
  roomId: number
  startDate: string
  endDate: string
  deposit?: number
}

export interface Contract {
  id: number
  contractCode: string
  studentId: number
  roomId: number
  startDate: string
  endDate: string
  monthlyFee: number
  deposit: number
  status: ContractStatus
  signedFileName?: string | null
}

export interface UtilityReadingRequest {
  roomId: number
  month: number
  year: number
  electricityOld: number
  electricityNew: number
  waterOld: number
  waterNew: number
}

export interface Invoice {
  id: number
  invoiceCode: string
  contractId: number
  studentId: number
  month: number
  year: number
  roomFee: number
  electricityFee: number
  waterFee: number
  serviceFee: number
  totalAmount: number
  status: InvoiceStatus
  dueDate: string
}
