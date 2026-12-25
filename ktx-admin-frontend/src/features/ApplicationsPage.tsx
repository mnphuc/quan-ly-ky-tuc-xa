import { SelectInput } from '@/components/common/SelectInput'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiClient, unwrap, getErrorMessage } from '@/api/client'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { FormField } from '@/components/common/FormField'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable, type Column } from '@/components/common/DataTable'
import type { PageResponse } from '@/types'

const path = '/contracts/applications'
const states = {
  WAITING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã rút',
}
interface Application {
  id: number
  studentCode: string
  studentName: string
  sourceId: number | null
  sourceLabel: string | null
  roomLabel: string
  monthlyFee: number
  startDate: string
  endDate: string
  reason: string
  decision: string | null
  status: keyof typeof states
  createdAt: string
  contractId: number | null
}
function useApplications(page: number, status?: string) {
  return useQuery({
    queryKey: ['applications', page, status],
    queryFn: () =>
      unwrap<PageResponse<Application>>(apiClient.get(path, { params: { page, status } })),
    refetchInterval: 30000,
  })
}
const details: Column<Application>[] = [
  {
    key: 'type',
    header: 'Loại đơn',
    cell: (a) => (
      <>
        <p className="font-medium">{a.sourceId ? 'Chuyển phòng' : 'Đăng ký mới'}</p>
        <span className="text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</span>
      </>
    ),
  },
  {
    key: 'room',
    header: 'Phòng đăng ký',
    cell: (a) => (
      <>
        <p>{a.roomLabel}</p>
        <span className="text-xs text-muted-foreground">{formatCurrency(a.monthlyFee)}/tháng</span>
      </>
    ),
  },
  {
    key: 'dates',
    header: 'Thời gian',
    cell: (a) => (
      <>
        {formatDate(a.startDate)} – {formatDate(a.endDate)}
      </>
    ),
  },
  {
    key: 'status',
    header: 'Trạng thái',
    cell: (a) => (
      <Badge
        variant={
          a.status === 'APPROVED'
            ? 'default'
            : a.status === 'REJECTED'
              ? 'destructive'
              : 'secondary'
        }
      >
        {states[a.status]}
      </Badge>
    ),
  },
]
function Detail({ item: a }: { item: Application }) {
  return (
    <div className="grid gap-2 rounded-md bg-muted p-4 text-sm break-words">
      <p className="font-medium">
        {a.studentName} · {a.studentCode}
      </p>
      <p>
        {a.sourceLabel ? a.sourceLabel + ' → ' : ''}
        {a.roomLabel} · {formatCurrency(a.monthlyFee)}/tháng
      </p>
      <p>
        {formatDate(a.startDate)} – {formatDate(a.endDate)}
      </p>
      <p className="whitespace-pre-wrap">{a.reason}</p>
      {a.decision && (
        <p className="border-t pt-2 whitespace-pre-wrap">Phản hồi của cán bộ — {a.decision}</p>
      )}
      {a.contractId && <p>Hợp đồng số {a.contractId}</p>}
    </div>
  )
}

export default function ApplicationsPage() {
  const [page, setPage] = useState(0)
  const [status, setStatus] = useState('WAITING')
  const [item, setItem] = useState<Application | null>(null)
  const query = useApplications(page, status === 'all' ? undefined : status)
  const client = useQueryClient()
  const review = useMutation({
    mutationFn: (data: { approve: boolean; note: string; deposit: number }) =>
      apiClient.put(path + '/' + item?.id + '/review', data),
    onSuccess: (_, body) => {
      toast.success(body.approve ? 'Đã duyệt đơn và cập nhật hợp đồng' : 'Đã từ chối đơn')
      setItem(null)
      setPage(0)
      void client.invalidateQueries()
    },
  })
  const columns: Column<Application>[] = [
    {
      key: 'student',
      header: 'Sinh viên',
      cell: (a) => (
        <>
          <p className="font-medium">{a.studentName}</p>
          <span className="text-xs text-muted-foreground">{a.studentCode}</span>
        </>
      ),
    },
    ...details,
    {
      key: 'action',
      header: '',
      cell: (a) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            review.reset()
            setItem(a)
          }}
        >
          {a.status === 'WAITING' ? 'Xét đơn' : 'Chi tiết'}
        </Button>
      ),
    },
  ]
  const waiting = item?.status === 'WAITING'
  return (
    <>
      <PageHeader
        title="Đơn nội trú"
        description="Xét đăng ký chỗ ở và chuyển phòng. Đơn chờ duyệt chưa giữ chỗ."
        actions={
          <div className="w-44">
            <SelectInput
              aria-label="Trạng thái đơn"
              value={status}
              onChange={(v) => {
                setStatus(v)
                setPage(0)
              }}
              options={[
                { value: 'all', label: 'Tất cả trạng thái' },
                ...Object.entries(states).map(([value, label]) => ({ value, label })),
              ]}
            />
          </div>
        }
      />
      <DataTable
        columns={columns}
        data={query.data?.content}
        rowKey={(a) => a.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyText="Không có đơn ở trạng thái này"
        page={page}
        totalPages={query.data?.totalPages}
        totalElements={query.data?.totalElements}
        onPageChange={setPage}
      />
      {item && (
        <Dialog open onOpenChange={(open) => !open && !review.isPending && setItem(null)}>
          <DialogContent className="max-h-[90dvh] overflow-auto">
            <DialogHeader>
              <DialogTitle>{item.sourceId ? 'Đơn chuyển phòng' : 'Đơn đăng ký chỗ ở'}</DialogTitle>
              <DialogDescription>
                {waiting
                  ? item.sourceId
                    ? 'Duyệt để chuyển phòng hôm nay. Hợp đồng mới giữ tiền cọc và ngày hết hạn cũ.'
                    : 'Duyệt để tạo hợp đồng có hiệu lực và giữ chỗ. Ngày bắt đầu sớm nhất là hôm nay.'
                  : states[item.status]}
              </DialogDescription>
            </DialogHeader>
            <Detail item={item} />
            {waiting && (
              <form
                className="grid gap-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  const form = new FormData(e.currentTarget)
                  const approve =
                    (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'approve'
                  const note = String(form.get('note')).trim()
                  if (!approve && !note) {
                    toast.error('Nhập lý do từ chối')
                    return
                  }
                  review.mutate({
                    approve,
                    note,
                    deposit: approve ? Number(form.get('deposit')) : 0,
                  })
                }}
              >
                {!item.sourceId && (
                  <FormField label="Tiền cọc (đồng)" htmlFor="deposit">
                    <Input type="number" min={0} defaultValue={0} name="deposit" id="deposit" />
                  </FormField>
                )}
                <FormField label="Phản hồi cho sinh viên" htmlFor="note">
                  <Input name="note" id="note" maxLength={500} placeholder="Bắt buộc khi từ chối" />
                </FormField>
                {review.isError && (
                  <p role="alert" className="text-sm text-destructive">
                    {getErrorMessage(review.error)}
                  </p>
                )}
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setItem(null)}
                    disabled={review.isPending}
                  >
                    Đóng
                  </Button>
                  <Button
                    type="submit"
                    value="reject"
                    variant="destructive"
                    disabled={review.isPending}
                  >
                    Từ chối
                  </Button>
                  <Button type="submit" value="approve" disabled={review.isPending}>
                    {item.sourceId ? 'Duyệt chuyển phòng' : 'Duyệt và lập hợp đồng'}
                  </Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
