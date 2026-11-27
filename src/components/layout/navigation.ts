import {
  Building2,
  DoorOpen,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Receipt,
  ScrollText,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/types'

export interface NavItem {
  title: string
  path: string
  icon: LucideIcon
  roles: Role[]
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  {
    title: 'Tổng quan',
    path: '/',
    icon: LayoutDashboard,
    roles: ['ADMIN', 'MANAGER', 'STUDENT'],
    end: true,
  },
  {
    title: 'Sinh viên',
    path: '/students',
    icon: GraduationCap,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: 'Tòa nhà',
    path: '/buildings',
    icon: Building2,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: 'Phòng',
    path: '/rooms',
    icon: DoorOpen,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: 'Hợp đồng',
    path: '/contracts',
    icon: FileText,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: 'Hóa đơn',
    path: '/invoices',
    icon: Receipt,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: 'Hợp đồng của tôi',
    path: '/my-contract',
    icon: ScrollText,
    roles: ['STUDENT'],
  },
  {
    title: 'Hóa đơn của tôi',
    path: '/my-invoices',
    icon: Receipt,
    roles: ['STUDENT'],
  },
]

export function getNavTitle(pathname: string) {
  const match = NAV_ITEMS.find((item) =>
    item.end ? pathname === item.path : pathname.startsWith(item.path),
  )
  return match?.title ?? ''
}
