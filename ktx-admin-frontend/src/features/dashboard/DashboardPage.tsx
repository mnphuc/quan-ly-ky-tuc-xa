import type { ReactNode } from 'react'
import {
  Building2,
  DoorOpen,
  FileText,
  GraduationCap,
  Receipt,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import { MAX_PAGE_SIZE } from '@/lib/constants'
import { formatCurrency } from '@/lib/format'
import { useBuildings } from '../buildings/hooks'
import { useContracts } from '../contracts/hooks'
import { useInvoices } from '../invoices/hooks'
import { useRooms } from '../rooms/hooks'
import { useStudents } from '../students/hooks'

interface StatCardProps {
  title: string
  value: ReactNode
  hint?: string
  icon: LucideIcon
  loading?: boolean
}

function StatCard({ title, value, hint, icon: Icon, loading }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardDescription className="text-sm font-medium">{title}</CardDescription>
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-5" />
        </div>
      </CardHeader>
      <CardContent className="space-y-1">
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <CardTitle className="text-2xl font-semibold">{value}</CardTitle>
        )}
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  )
}

function StaffDashboard() {
  const students = useStudents({ page: 0, size: 1 })
  const buildings = useBuildings({ page: 0, size: 1 })
  const rooms = useRooms({ page: 0, size: MAX_PAGE_SIZE })
  const availableRooms = useRooms({ status: 'AVAILABLE', page: 0, size: 1 })
  const activeContracts = useContracts({ status: 'ACTIVE', page: 0, size: 1 })
  const pendingContracts = useContracts({ status: 'PENDING', page: 0, size: 1 })
  const invoices = useInvoices({ page: 0, size: MAX_PAGE_SIZE })

  const roomList = rooms.data?.content ?? []
  const invoiceList = invoices.data?.content ?? []

  const totalCapacity = roomList.reduce((sum, room) => sum + room.capacity, 0)
  const totalOccupancy = roomList.reduce(
    (sum, room) => sum + room.currentOccupancy,
    0,
  )
  const unpaidInvoices = invoiceList.filter(
    (invoice) => invoice.status !== 'PAID',
  )
  const revenue = invoiceList
    .filter((invoice) => invoice.status === 'PAID')
    .reduce((sum, invoice) => sum + invoice.totalAmount, 0)

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard
        title="Sinh viên"
        value={students.data?.totalElements ?? 0}
        hint="Tổng số sinh viên trong hệ thống"
        icon={GraduationCap}
        loading={students.isLoading}
      />
      <StatCard
        title="Tòa nhà"
        value={buildings.data?.totalElements ?? 0}
        hint="Số tòa nhà ký túc xá"
        icon={Building2}
        loading={buildings.isLoading}
      />
      <StatCard
        title="Phòng"
        value={rooms.data?.totalElements ?? 0}
        hint={`${availableRooms.data?.totalElements ?? 0} phòng còn chỗ · ${totalOccupancy}/${totalCapacity} chỗ đã sử dụng`}
        icon={DoorOpen}
        loading={rooms.isLoading}
      />
      <StatCard
        title="Hợp đồng đang hiệu lực"
        value={activeContracts.data?.totalElements ?? 0}
        hint={`${pendingContracts.data?.totalElements ?? 0} hợp đồng chờ duyệt`}
        icon={FileText}
        loading={activeContracts.isLoading}
      />
      <StatCard
        title="Hóa đơn chưa thanh toán"
        value={unpaidInvoices.length}
        hint={`${formatCurrency(unpaidInvoices.reduce((sum, invoice) => sum + invoice.totalAmount, 0))} cần thu`}
        icon={Receipt}
        loading={invoices.isLoading}
      />
      <StatCard
        title="Doanh thu đã thu"
        value={formatCurrency(revenue)}
        hint="Tổng các hóa đơn đã thanh toán"
        icon={Wallet}
        loading={invoices.isLoading}
      />
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description={`Xin chào ${user?.fullName ?? ''}, chào mừng bạn đến với hệ thống quản lý ký túc xá`}
      />
      <StaffDashboard />
    </>
  )
}
