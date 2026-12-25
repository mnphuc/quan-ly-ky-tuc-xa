import type {
  ContractStatus,
  Gender,
  GenderRestriction,
  InvoiceStatus,
  Role,
  RoomStatus,
  RoomType,
} from '@/types'

const storagePrefix = import.meta.env.BASE_URL === '/' ? 'ktx' : 'ktx_admin'
export const TOKEN_KEY = `${storagePrefix}_token`
export const USER_KEY = `${storagePrefix}_user`

export const PAGE_SIZE = 10

export const MAX_PAGE_SIZE = 100

export const ALLOWED_ROLES: Role[] = ['ADMIN', 'MANAGER']

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Quản trị viên',
  MANAGER: 'Quản lý',
  STUDENT: 'Sinh viên',
}

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
}

export const GENDER_RESTRICTION_LABELS: Record<GenderRestriction, string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  ANY: 'Không giới hạn',
}

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  STANDARD: 'Tiêu chuẩn',
  SERVICE: 'Dịch vụ',
  VIP: 'VIP',
}

export const ROOM_STATUS_LABELS: Record<RoomStatus, string> = {
  AVAILABLE: 'Còn chỗ',
  FULL: 'Đã đầy',
  MAINTENANCE: 'Bảo trì',
}

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  PENDING: 'Chờ duyệt',
  ACTIVE: 'Đang hiệu lực',
  TERMINATED: 'Đã chấm dứt',
  EXPIRED: 'Hết hạn',
}

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  UNPAID: 'Chưa thanh toán',
  PAID: 'Đã thanh toán',
  OVERDUE: 'Quá hạn',
}
