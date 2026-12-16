import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import {
  Building2,
  ChevronRight,
  CircleAlert,
  DoorOpen,
  FileText,
  GraduationCap,
  Receipt,
  RefreshCw,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { invoicesApi } from '@/api/invoices'
import { roomsApi } from '@/api/rooms'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import { formatCurrency } from '@/lib/format'
import { fetchAllPages } from '@/lib/pagination'
import { cn } from '@/lib/utils'
import { useBuildings } from '../buildings/hooks'
import { useContracts } from '../contracts/hooks'
import { useRooms } from '../rooms/hooks'
import { useStudents } from '../students/hooks'

interface QueryState {
  isLoading: boolean
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

interface StatCardProps {
  title: string
  value: ReactNode
  hint?: ReactNode
  icon: LucideIcon
  queries: QueryState[]
  to?: string
  linkLabel?: string
}

function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  queries,
  to,
  linkLabel,
}: StatCardProps) {
  const loading = queries.some((query) => query.isLoading)
  const failed = queries.filter((query) => query.isError)
  const retrying = failed.some((query) => query.isFetching)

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
        ) : failed.length > 0 ? (
          <div role="alert" className="space-y-2">
            <p className="flex items-center gap-1.5 font-medium text-destructive">
              <CircleAlert className="size-4" />
              Không tải được
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={retrying}
              onClick={() => failed.forEach((query) => query.refetch())}
            >
              <RefreshCw className={cn(retrying && 'animate-spin')} />
              Thử lại
            </Button>
          </div>
        ) : (
          <>
            <CardTitle className="text-2xl font-semibold tabular-nums">
              {value}
            </CardTitle>
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          </>
        )}
        {to && linkLabel && !loading && failed.length === 0 && (
          <Link
            to={to}
            className="inline-flex items-center gap-0.5 pt-1 text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none pointer-coarse:min-h-11"
          >
            {linkLabel}
            <ChevronRight className="size-3.5" />
          </Link>
        )}
      </CardContent>
    </Card>
  )
}

interface TaskItem {
  key: string
  count: number
  label: string
  description: string
  to: string
  tone?: 'default' | 'danger'
}

function TaskList({
  items,
  queries,
}: {
  items: TaskItem[]
  queries: QueryState[]
}) {
  const loading = queries.some((query) => query.isLoading)
  const failed = queries.filter((query) => query.isError)
  const pending = items.filter((item) => item.count > 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Cần xử lý</h2>
        </CardTitle>
        <CardDescription>
          Các việc đang chờ quản lý ký túc xá thực hiện
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : failed.length > 0 ? (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p className="flex items-center gap-1.5 text-sm font-medium text-destructive">
              <CircleAlert className="size-4" />
              Không tải được danh sách việc cần xử lý
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => failed.forEach((query) => query.refetch())}
            >
              <RefreshCw />
              Thử lại
            </Button>
          </div>
        ) : pending.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Không có hợp đồng chờ duyệt hay hóa đơn cần thu.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {pending.map((item) => (
              <li key={item.key}>
                <Link
                  to={item.to}
                  className="flex min-h-14 items-center gap-3 px-3 py-2 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
                >
                  <span
                    className={cn(
                      'flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-semibold tabular-nums',
                      item.tone === 'danger'
                        ? 'bg-destructive/10 text-destructive'
                        : 'bg-primary/10 text-primary',
                    )}
                  >
                    {item.count}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">
                      {item.label}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function StaffDashboard() {
  const students = useStudents({ page: 0, size: 1 })
  const buildings = useBuildings({ page: 0, size: 1 })
  const availableRooms = useRooms({ status: 'AVAILABLE', page: 0, size: 1 })
  const activeContracts = useContracts({ status: 'ACTIVE', page: 0, size: 1 })
  const pendingContracts = useContracts({ status: 'PENDING', page: 0, size: 1 })

  const rooms = useQuery({
    queryKey: ['rooms', 'dashboard-all'],
    queryFn: () => fetchAllPages((page, size) => roomsApi.list({ page, size })),
  })
  const invoices = useQuery({
    queryKey: ['invoices', 'dashboard-all'],
    queryFn: () =>
      fetchAllPages((page, size) => invoicesApi.list({ page, size })),
  })

  const roomList = rooms.data ?? []
  const invoiceList = invoices.data ?? []

  const totalCapacity = roomList.reduce((sum, room) => sum + room.capacity, 0)
  const totalOccupancy = roomList.reduce(
    (sum, room) => sum + room.currentOccupancy,
    0,
  )
  const unpaidInvoices = invoiceList.filter(
    (invoice) => invoice.status !== 'PAID',
  )
  const unpaidAmount = unpaidInvoices.reduce(
    (sum, invoice) => sum + invoice.totalAmount,
    0,
  )
  const revenue = invoiceList
    .filter((invoice) => invoice.status === 'PAID')
    .reduce((sum, invoice) => sum + invoice.totalAmount, 0)

  const pendingCount = pendingContracts.data?.totalElements ?? 0
  const overdueCount = unpaidInvoices.filter(
    (invoice) => invoice.status === 'OVERDUE',
  ).length
  const unpaidOnlyCount = unpaidInvoices.length - overdueCount

  return (
    <div className="space-y-4">
      <TaskList
        queries={[pendingContracts, invoices]}
        items={[
          {
            key: 'pending-contracts',
            count: pendingCount,
            label: 'Hợp đồng chờ duyệt',
            description: 'Xem và duyệt để sinh viên được nhận phòng',
            to: '/contracts?status=PENDING',
          },
          {
            key: 'overdue-invoices',
            count: overdueCount,
            label: 'Hóa đơn quá hạn',
            description: 'Đã quá hạn thanh toán, cần nhắc sinh viên',
            to: '/invoices?status=OVERDUE',
            tone: 'danger',
          },
          {
            key: 'unpaid-invoices',
            count: unpaidOnlyCount,
            label: 'Hóa đơn chưa thanh toán',
            description: 'Còn trong hạn thanh toán',
            to: '/invoices?status=UNPAID',
          },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Sinh viên"
          value={students.data?.totalElements}
          hint="Tổng số sinh viên trong hệ thống"
          icon={GraduationCap}
          queries={[students]}
          to="/students"
          linkLabel="Xem danh sách sinh viên"
        />
        <StatCard
          title="Tòa nhà"
          value={buildings.data?.totalElements}
          hint="Số tòa nhà ký túc xá"
          icon={Building2}
          queries={[buildings]}
          to="/buildings"
          linkLabel="Xem danh sách tòa nhà"
        />
        <StatCard
          title="Phòng"
          value={roomList.length}
          hint={`${availableRooms.data?.totalElements ?? 0} phòng còn chỗ · ${totalOccupancy}/${totalCapacity} chỗ đã sử dụng`}
          icon={DoorOpen}
          queries={[rooms, availableRooms]}
          to="/rooms?status=AVAILABLE"
          linkLabel="Xem phòng còn chỗ"
        />
        <StatCard
          title="Hợp đồng đang hiệu lực"
          value={activeContracts.data?.totalElements}
          hint={`${pendingCount} hợp đồng chờ duyệt`}
          icon={FileText}
          queries={[activeContracts, pendingContracts]}
          to="/contracts?status=ACTIVE"
          linkLabel="Xem hợp đồng đang hiệu lực"
        />
        <StatCard
          title="Hóa đơn chưa thanh toán"
          value={unpaidInvoices.length}
          hint={`${formatCurrency(unpaidAmount)} cần thu, gồm cả hóa đơn quá hạn`}
          icon={Receipt}
          queries={[invoices]}
          to="/invoices?status=UNPAID"
          linkLabel="Xem hóa đơn chưa thanh toán"
        />
        <StatCard
          title="Doanh thu đã thu"
          value={formatCurrency(revenue)}
          hint="Tổng tất cả hóa đơn đã thanh toán từ trước đến nay"
          icon={Wallet}
          queries={[invoices]}
          to="/invoices?status=PAID"
          linkLabel="Xem hóa đơn đã thanh toán"
        />
      </div>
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
