import { useState } from 'react'
import { LoadError } from '@/components/common/LoadError'
import { CalendarRange, DoorOpen, FileDown, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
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
import { PAGE_SIZE } from '@/lib/constants'
import { formatCurrency, formatDate } from '@/lib/format'
import { useMyStudent } from '../students/hooks'
import { useContracts, useDownloadSignedContract } from './hooks'

export default function MyContractPage() {
  const [page, setPage] = useState(0)
  const student = useMyStudent()
  const studentId = student.data?.id
  const contractsQuery = useContracts(
    { studentId, page, size: PAGE_SIZE },
    studentId !== undefined,
  )
  const data = contractsQuery.data
  const downloadSigned = useDownloadSignedContract()
  const isLoading = student.isLoading || contractsQuery.isLoading

  const contracts = data?.content ?? []

  return (
    <>
      <PageHeader
        title="Hợp đồng của tôi"
        description="Thông tin hợp đồng nội trú của bạn"
      />
      {student.isError ? (
        <StudentProfileNotice error={student.error} />
      ) : isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : contractsQuery.isError ? (
        <LoadError
          message="Không tải được danh sách hợp đồng."
          onRetry={() => contractsQuery.refetch()}
        />
      ) : contracts.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Bạn chưa có hợp đồng nội trú nào.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {contracts.map((contract) => (
            <Card key={contract.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <CardTitle>{contract.contractCode}</CardTitle>
                    <CardDescription>
                      {contract.roomNumber
                        ? `${contract.buildingName ? `${contract.buildingName} - ` : ''}Phòng ${contract.roomNumber}`
                        : `Phòng #${contract.roomId}`}
                    </CardDescription>
                  </div>
                  <StatusBadge type="contract" status={contract.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <CalendarRange className="size-4 text-muted-foreground" />
                  <span>
                    {formatDate(contract.startDate)} -{' '}
                    {formatDate(contract.actualEndDate ?? contract.endDate)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Wallet className="size-4 text-muted-foreground" />
                  <span>Phí hàng tháng: {formatCurrency(contract.monthlyFee)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <DoorOpen className="size-4 text-muted-foreground" />
                  <span>Đặt cọc: {formatCurrency(contract.deposit)}</span>
                </div>
                {contract.signedFileName && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={downloadSigned.isPending}
                    onClick={() => downloadSigned.mutate(contract)}
                  >
                    <FileDown />
                    Tải bản hợp đồng đã ký
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 text-sm lg:col-span-2">
              <Button
                variant="outline"
                size="sm"
                disabled={contractsQuery.isFetching || data.page === 0}
                onClick={() => setPage(data.page - 1)}
              >
                Trước
              </Button>
              Trang {data.page + 1} / {data.totalPages}
              <Button
                variant="outline"
                size="sm"
                disabled={contractsQuery.isFetching || data.last}
                onClick={() => setPage(data.page + 1)}
              >
                Sau
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
