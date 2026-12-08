import type {
  BuildingRequest,
  RegisterRequest,
  RoomRequest,
  StudentRequest,
} from './types'

let counter = 0

export function uid() {
  counter += 1
  const time = Date.now().toString(36).slice(-5)
  const rand = Math.random().toString(36).slice(2, 5)
  return `${time}${rand}${counter}`.toUpperCase()
}

export function isoDate(offsetDays = 0, base = new Date()) {
  const date = new Date(base)
  date.setDate(date.getDate() + offsetDays)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function viDate(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export function vnd(value: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(value)
}

export function studentData(overrides: Partial<StudentRequest> = {}): StudentRequest {
  const id = uid()
  return {
    studentCode: `E2E${id}`,
    fullName: `Sinh Viên E2E ${id}`,
    gender: 'MALE',
    dateOfBirth: '2004-05-20',
    phone: '0912345678',
    email: `e2e.${id.toLowerCase()}@ktx.test`,
    faculty: 'Công nghệ thông tin',
    className: 'D21CQCN01',
    hometown: 'Hà Nội',
    ...overrides,
  }
}

export function registerData(overrides: Partial<RegisterRequest> = {}): RegisterRequest {
  const id = uid()
  return {
    username: `e2e_${id.toLowerCase()}`,
    password: 'Secret@123',
    fullName: `Sinh Viên E2E ${id}`,
    email: `e2e.${id.toLowerCase()}@ktx.test`,
    studentCode: `E2E${id}`,
    gender: 'MALE',
    dateOfBirth: '2004-05-20',
    phone: '0912345678',
    faculty: 'Công nghệ thông tin',
    className: 'D21CQCN01',
    hometown: 'Hà Nội',
    ...overrides,
  }
}

export function buildingData(overrides: Partial<BuildingRequest> = {}): BuildingRequest {
  const id = uid()
  return {
    code: `E2E${id}`.slice(0, 20),
    name: `Tòa E2E ${id}`,
    genderRestriction: 'ANY',
    floors: 5,
    description: 'Tạo bởi bộ kiểm thử E2E',
    ...overrides,
  }
}

export function roomData(
  buildingId: number,
  overrides: Partial<RoomRequest> = {},
): RoomRequest {
  return {
    buildingId,
    roomNumber: `P${uid()}`.slice(0, 20),
    floor: 1,
    roomType: 'STANDARD',
    capacity: 4,
    pricePerMonth: 500000,
    ...overrides,
  }
}

const ELECTRICITY_TIERS: Array<[number, number]> = [
  [50, 1984],
  [100, 2050],
  [200, 2380],
  [300, 2998],
  [400, 3350],
  [Number.POSITIVE_INFINITY, 3460],
]

export const WATER_PRICE = 15000
export const SERVICE_FEE = 50000

export const PERSONS_PER_NORM = 4

export function electricityFee(usage: number, occupants = 1) {
  const normFactor = occupants / PERSONS_PER_NORM
  let total = 0
  let lower = 0
  for (const [upper, price] of ELECTRICITY_TIERS) {
    if (usage <= lower) break
    const bound = Math.min(usage, upper * normFactor)
    total += (bound - lower) * price
    lower = bound
  }
  return total
}
