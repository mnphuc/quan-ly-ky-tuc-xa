const currencyFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
})

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const dateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatCurrency(value: number | null | undefined) {
  return currencyFormatter.format(value ?? 0)
}

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

function parseDate(value: string) {
  const match = DATE_ONLY_PATTERN.exec(value)
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  return new Date(value)
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '-'
  const date = parseDate(value)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date)
}

export function toDateInput(value: string | null | undefined) {
  return value ? value.slice(0, 10) : ''
}

interface StudentRef {
  studentId: number
  studentName?: string | null
}

interface RoomRef {
  roomId: number
  roomNumber?: string | null
  buildingName?: string | null
}

export function formatStudentName(item: StudentRef) {
  return item.studentName ?? `#${item.studentId}`
}

export function formatRoomName(item: RoomRef) {
  return item.roomNumber
    ? `${item.buildingName ? `${item.buildingName} - ` : ''}${item.roomNumber}`
    : `#${item.roomId}`
}
