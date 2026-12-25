import type {
  ContractStatus,
  Gender,
  InvoiceStatus,
  Role,
} from '@/types'

const storagePrefix = import.meta.env.BASE_URL === '/' ? 'ktx' : 'ktx_student'
export const TOKEN_KEY = `${storagePrefix}_token`
export const USER_KEY = `${storagePrefix}_user`

export const PAGE_SIZE = 10

export const MAX_PAGE_SIZE = 100

export const ALLOWED_ROLES: Role[] = ['STUDENT']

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
