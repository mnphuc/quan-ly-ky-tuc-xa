import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  CircleAlert,
  FileText,
  Receipt,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { StudentProfileNotice } from '@/components/common/StudentProfileNotice'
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
import { invoicesApi } from '@/api/invoices'
import { formatCurrency } from '@/lib/format'
import { useContracts } from '../contracts/hooks'
import { StudentProfile } from '../students/StudentProfile'
import { useMyStudent } from '../students/hooks'

interface StatCardProps {
  title: string
  value: ReactNode
  hint?: string
  icon: LucideIcon
  loading?: boolean
  error?: boolean
  retrying?: boolean
  onRetry?: () => void
}

function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  loading,
  error,
  retrying,
  onRetry,
}: StatCardProps) {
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
        ) : error ? (
          <div role="alert" className="space-y-2">
            <p className="flex items-center gap-1.5 font-medium text-destructive">
              <CircleAlert className="size-4" />
              Không tải được
            </p>
            <Button variant="outline" size="sm" disabled={retrying} onClick={onRetry}>
              <RefreshCw className={retrying ? 'animate-spin' : undefined} />
              Thử lại
            </Button>
          </div>
        ) : (
          <>
            <CardTitle className="text-2xl font-semibold">{value}</CardTitle>
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          </>
        )}
      </CardContent>
    </Card>
  )
}

function StudentDashboard() {
  const student = useMyStudent()
  const studentId = student.data?.id
  const enabled = studentId !== undefined
  const contracts = useContracts(
    { studentId, status: 'ACTIVE', page: 0, size: 1 },
    enabled,
  )
  const invoices = useQuery({
    queryKey: ['invoices', 'summary', studentId],
    queryFn: invoicesApi.summary,
    enabled,
  })

  if (student.isError) {
    return <StudentProfileNotice error={student.error} />
  }

  const activeContract = contracts.data?.content[0]
  const overdue = invoices.data?.overdueCount ?? 0
  const loading = student.isLoading

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <StatCard
        title="Hợp đồng hiện tại"
        value={activeContract ? activeContract.contractCode : 'Chưa có'}
        hint={
          activeContract
            ? `Phí hàng tháng ${formatCurrency(activeContract.monthlyFee)}`
            : 'Bạn chưa có hợp đồng đang hiệu lực'
        }
        icon={FileText}
        loading={loading || contracts.isLoading}
        error={contracts.isError}
        retrying={contracts.isFetching}
        onRetry={() => contracts.refetch()}
      />
      <StatCard
        title="Hóa đơn cần thanh toán"
        value={invoices.data?.outstandingCount}
        hint={`${formatCurrency(invoices.data?.outstandingAmount)} chưa thanh toán${overdue ? ' · ' + overdue + ' hóa đơn quá hạn' : ''}`}
        icon={Receipt}
        loading={loading || invoices.isLoading}
        error={invoices.isError}
        retrying={invoices.isFetching}
        onRetry={() => invoices.refetch()}
      />
      {student.data && <StudentProfile student={student.data} />}
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description={`Xin chào ${user?.fullName ?? ''}, chào mừng bạn đến với cổng sinh viên ký túc xá`}
      />
      <StudentDashboard />
    </>
  )
}
