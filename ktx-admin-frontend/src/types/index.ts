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

export interface StudentListParams extends PageParams {
  keyword?: string
  faculty?: string
}

export interface RoomListParams extends PageParams {
  buildingId?: number
  status?: RoomStatus
}

export interface AvailableRoomParams {
  buildingId?: number
  gender?: GenderRestriction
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

export type StudentRequest = Omit<Student, 'id' | 'userId'> & {
  userId?: number | null
}

export interface StudentImportRowError {
  row: number
  studentCode: string | null
  message: string
}

export interface StudentImportResult {
  totalRows: number
  successCount: number
  failedCount: number
  errors: StudentImportRowError[]
}

export interface Building {
  id: number
  code: string
  name: string
  genderRestriction: GenderRestriction
  floors: number
  description: string | null
}

export type BuildingRequest = Omit<Building, 'id'>

export interface Room {
  id: number
  buildingId: number
  buildingCode: string
  buildingName: string
  genderRestriction: GenderRestriction
  roomNumber: string
  floor: number
  roomType: RoomType
  capacity: number
  currentOccupancy: number
  pricePerMonth: number
  status: RoomStatus
}

export type RoomRequest = Pick<
  Room,
  | 'buildingId'
  | 'roomNumber'
  | 'floor'
  | 'roomType'
  | 'capacity'
  | 'pricePerMonth'
> &
  Partial<Pick<Room, 'status'>>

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
  paidBy?: number | null
}

export interface GenerateInvoiceRequest {
  reading?: UtilityReadingRequest
  contractId: number
  month: number
  year: number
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

export interface UtilityReading extends UtilityReadingRequest {
  id: number
}
