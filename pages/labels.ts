import type {
  ContractStatus,
  Gender,
  GenderRestriction,
  InvoiceStatus,
  RoomStatus,
  RoomType,
} from '../utils/types'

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
