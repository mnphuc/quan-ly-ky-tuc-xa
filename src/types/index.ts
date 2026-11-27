export type Role = 'ADMIN' | 'MANAGER' | 'STUDENT'

export type Gender = 'MALE' | 'FEMALE'

export type BuildingGender = Gender | 'MIXED'

export type RoomStatus = 'AVAILABLE' | 'FULL' | 'MAINTENANCE'

export type ContractStatus = 'PENDING' | 'ACTIVE' | 'TERMINATED' | 'EXPIRED'

export type InvoiceStatus = 'UNPAID' | 'PAID' | 'OVERDUE'

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface PageParams {
  page?: number
  size?: number
  keyword?: string
}

export interface User {
  id: number
  username: string
  fullName: string
  email: string
  role: Role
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
  role?: Role
}

export interface LoginResponse {
  accessToken: string
  tokenType: string
  user: User
}

export interface Student {
  id: number
  userId: number | null
  studentCode: string
  fullName: string
  gender: Gender
  dateOfBirth: string
  phone: string
  email: string
  faculty: string
  className: string
  hometown: string
}

export type StudentRequest = Omit<Student, 'id' | 'userId'>

export interface Building {
  id: number
  code: string
  name: string
  gender: BuildingGender
  floors: number
  description: string
}

export type BuildingRequest = Omit<Building, 'id'>

export interface Room {
  id: number
  buildingId: number
  buildingName: string
  roomNumber: string
  floor: number
  roomType: string
  capacity: number
  currentOccupancy: number
  pricePerMonth: number
  status: RoomStatus
}

export type RoomRequest = Omit<
  Room,
  'id' | 'buildingName' | 'currentOccupancy' | 'status'
> &
  Partial<Pick<Room, 'status'>>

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
}

export interface ContractRequest {
  studentId: number
  roomId: number
  startDate: string
  endDate: string
  deposit: number
}

export interface Invoice {
  id: number
  invoiceCode: string
  contractId: number
  roomId: number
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
  paidAt: string | null
}

export interface GenerateInvoiceRequest {
  contractId: number
  month: number
  year: number
  electricityOld: number
  electricityNew: number
  waterOld: number
  waterNew: number
}
