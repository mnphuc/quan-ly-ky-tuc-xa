import { ClipboardList, LayoutDashboard, Receipt, ScrollText, type LucideIcon } from 'lucide-react'

export interface NavItem {
  title: string
  path: string
  icon: LucideIcon
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  {
    title: 'Tổng quan',
    path: '/',
    icon: LayoutDashboard,
    end: true,
  },
  {
    title: 'Đăng ký & chuyển phòng',
    path: '/applications',
    icon: ClipboardList,
  },
  {
    title: 'Hợp đồng của tôi',
    path: '/my-contract',
    icon: ScrollText,
  },
  {
    title: 'Hóa đơn của tôi',
    path: '/my-invoices',
    icon: Receipt,
  },
]

export function getNavTitle(pathname: string) {
  const match = NAV_ITEMS.find((item) =>
    item.end ? pathname === item.path : pathname.startsWith(item.path),
  )
  return match?.title ?? ''
}
