import { useMyStudent } from './students/hooks'
import { useContracts } from './contracts/hooks'
import { Link } from 'react-router'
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

interface Room {
  id: number
  roomNumber: string
  buildingName: string
  genderRestriction: string
  capacity: number
  currentOccupancy: number
  pricePerMonth: number
  floor: number
}

export default function ApplicationsPage() {
  const [page, setPage] = useState(0)
  const [item, setItem] = useState<Application | null>(null)
  const [creating, setCreating] = useState(false)
  const [roomId, setRoomId] = useState('')
  const client = useQueryClient()
  const student = useMyStudent()
  const active = useContracts({ status: 'ACTIVE', size: 1 }, true, 30000)
  const pending = useContracts({ status: 'PENDING', size: 1 }, true, 30000)
  const current = active.data?.content[0]
  const query = useApplications(page)
  const waiting = useApplications(0, 'WAITING')
  const rooms = useQuery({
    queryKey: ['available-rooms'],
    queryFn: () => unwrap<Room[]>(apiClient.get('/rooms/available')),
    enabled: creating,
  })
  const available = rooms.data?.filter(
    (r) =>
      r.id !== current?.roomId &&
      (r.genderRestriction === 'ANY' || r.genderRestriction === student.data?.gender),
  )
  const selected = available?.find((r) => String(r.id) === roomId)
  const [today] = useState(() =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()),
  )
  const errors = [student, active, pending, query, waiting].find((q) => q.isError)
  const blocked = waiting.data?.totalElements
    ? 'Bạn đang có đơn chờ duyệt. Có thể rút đơn trước khi gửi đơn khác.'
    : pending.data?.totalElements
      ? 'Bạn đã có hợp đồng chờ duyệt.'
      : current && (current.startDate > today || current.endDate <= today)
        ? 'Chỉ chuyển phòng khi đã bắt đầu ở và còn ít nhất một ngày trước khi hết hạn.'
        : ''
  const action = useMutation({
    mutationFn: (
      data:
        | { id: number }
        | {
            roomId: number
            sourceId?: number
            reason: string
            startDate?: string
            endDate?: string
          },
    ) =>
      'id' in data ? apiClient.put(path + '/' + data.id + '/cancel') : apiClient.post(path, data),
    onSuccess: (_, v) => {
      toast.success('id' in v ? 'Đã rút đơn' : 'Đã gửi đơn cho cán bộ ký túc xá')
      setCreating(false)
      setItem(null)
      setPage(0)
      void client.invalidateQueries()
    },
    onError: () => {
      void rooms.refetch()
    },
  })
  const columns: Column<Application>[] = [
    ...details,
    {
      key: 'view',
      header: '',
      cell: (a) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            action.reset()
            setItem(a)
          }}
        >
          Chi tiết
        </Button>
      ),
    },
  ]
  return (
    <>
      <PageHeader
        title="Đăng ký & chuyển phòng"
        description={
          current
            ? 'Phòng hiện tại — ' +
              current.buildingName +
              ' · ' +
              current.roomNumber +
              ' · đến ' +
              formatDate(current.endDate)
            : 'Chọn phòng còn chỗ phù hợp với hồ sơ của bạn. Đơn chờ duyệt chưa giữ chỗ.'
        }
        actions={
          <Button
            disabled={
              !!blocked ||
              !!errors ||
              !student.data ||
              !active.data ||
              !pending.data ||
              !waiting.data
            }
            onClick={() => {
              setCreating(true)
              setRoomId('')
              action.reset()
            }}
          >
            {current ? 'Xin chuyển phòng' : 'Đăng ký chỗ ở'}
          </Button>
        }
      />
      {errors ? (
        <p role="alert">
          {getErrorMessage(errors.error)}{' '}
          <Button variant="outline" onClick={() => client.invalidateQueries()}>
            Tải lại
          </Button>
        </p>
      ) : (
        blocked && <p className="text-sm text-muted-foreground">{blocked}</p>
      )}
      <DataTable
        columns={columns}
        data={query.data?.content}
        rowKey={(a) => a.id}
        isLoading={query.isLoading}
        emptyText="Bạn chưa có đơn nội trú"
        page={page}
        totalPages={query.data?.totalPages}
        totalElements={query.data?.totalElements}
        onPageChange={setPage}
      />
      {item && (
        <Dialog open onOpenChange={(open) => !open && !action.isPending && setItem(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{item.sourceId ? 'Chuyển phòng' : 'Đăng ký chỗ ở'}</DialogTitle>
              <DialogDescription>{states[item.status]}</DialogDescription>
            </DialogHeader>
            <Detail item={item} />
            {action.isError && <p role="alert">{getErrorMessage(action.error)}</p>}
            <DialogFooter>
              {item.status === 'WAITING' && (
                <Button
                  variant="destructive"
                  disabled={action.isPending}
                  onClick={() => action.mutate({ id: item.id })}
                >
                  Rút đơn
                </Button>
              )}
              {item.contractId && (
                <Button asChild>
                  <Link to="/my-contract">Xem hợp đồng</Link>
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {creating && (
        <Dialog open onOpenChange={(open) => !open && !action.isPending && setCreating(false)}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{current ? 'Xin chuyển phòng' : 'Đăng ký chỗ ở'}</DialogTitle>
              <DialogDescription>
                {current
                  ? 'Chuyển phòng từ ngày duyệt, giữ tiền cọc và ngày hết hạn. Tiền phòng và dịch vụ tháng chuyển được tính theo ngày.'
                  : 'Ngày bắt đầu thực tế không sớm hơn ngày duyệt đơn.'}
              </DialogDescription>
            </DialogHeader>
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                const form = new FormData(e.currentTarget)
                if (!selected) return
                action.mutate({
                  roomId: selected.id,
                  sourceId: current?.id,
                  reason: String(form.get('reason')).trim(),
                  startDate: current ? undefined : String(form.get('startDate')),
                  endDate: current ? undefined : String(form.get('endDate')),
                })
              }}
            >
              <FormField label="Phòng đăng ký" htmlFor="room">
                <select
                  className="h-10 w-full min-w-0 rounded-md border bg-background px-2 text-sm"
                  id="room"
                  value={roomId}
                  required
                  onChange={(e) => setRoomId(e.target.value)}
                >
                  <option value="">
                    {rooms.isLoading
                      ? 'Đang tải phòng…'
                      : available?.length
                        ? 'Chọn tòa và phòng'
                        : 'Chưa có phòng phù hợp'}
                  </option>
                  {available?.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.buildingName} · {r.roomNumber} — {formatCurrency(r.pricePerMonth)}/tháng
                    </option>
                  ))}
                </select>
              </FormField>
              {rooms.isError && <p role="alert">{getErrorMessage(rooms.error)}</p>}
              {selected && (
                <p className="text-sm text-muted-foreground">
                  Tầng {selected.floor} · Còn {selected.capacity - selected.currentOccupancy}/
                  {selected.capacity} chỗ · {formatCurrency(selected.pricePerMonth)}/tháng
                </p>
              )}
              {!current && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField label="Ngày bắt đầu" htmlFor="startDate">
                    <Input
                      id="startDate"
                      name="startDate"
                      type="date"
                      min={today}
                      defaultValue={today}
                      required
                    />
                  </FormField>
                  <FormField label="Ngày kết thúc" htmlFor="endDate">
                    <Input id="endDate" name="endDate" type="date" min={today} required />
                  </FormField>
                </div>
              )}
              <FormField label="Lý do đăng ký" htmlFor="reason">
                <textarea
                  className="min-h-20 w-full rounded-md border p-3 text-sm"
                  id="reason"
                  name="reason"
                  required
                  maxLength={500}
                />
              </FormField>
              {action.isError && (
                <p className="text-sm text-destructive" role="alert">
                  {getErrorMessage(action.error)}
                </p>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreating(false)}
                  disabled={action.isPending}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={!selected || action.isPending}>
                  Gửi đơn
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
