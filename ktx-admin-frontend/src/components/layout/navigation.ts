import {
  Building2,
  DoorOpen,
  FileText,
  GraduationCap,
  ClipboardList,
  LayoutDashboard,
  Receipt,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  title: string
  path: string
  icon: LucideIcon
  end?: boolean
  adminOnly?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  {
    title: 'Tổng quan',
    path: '/',
    icon: LayoutDashboard,
    end: true,
  },
  { title: 'Đơn nội trú', path: '/applications', icon: ClipboardList },
  {
    title: 'Sinh viên',
    path: '/students',
    icon: GraduationCap,
  },
  {
    title: 'Tòa nhà',
    path: '/buildings',
    icon: Building2,
  },
  {
    title: 'Phòng',
    path: '/rooms',
    icon: DoorOpen,
  },
  {
    title: 'Hợp đồng',
    path: '/contracts',
    icon: FileText,
  },
  {
    title: 'Hóa đơn',
    path: '/invoices',
    icon: Receipt,
  },
  {
    title: 'Người dùng',
    path: '/users',
    icon: UsersRound,
    adminOnly: true,
  },
]

export function getNavTitle(pathname: string) {
  const match = NAV_ITEMS.find((item) =>
    item.end ? pathname === item.path : pathname.startsWith(item.path),
  )
  return match?.title ?? ''
}
