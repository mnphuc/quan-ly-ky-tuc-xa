import { useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { StudentProfileNotice } from '@/components/common/StudentProfileNotice'
import { LoadError } from '@/components/common/LoadError'
import { SelectInput } from '@/components/common/SelectInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { InvoiceStatus } from '@/types'
import { INVOICE_STATUS_LABELS, PAGE_SIZE } from '@/lib/constants'
import { useMyStudent } from '../students/hooks'
import { InvoiceTable } from './InvoiceTable'
import { transferConfigured } from './transfer'
import { useInvoices } from './hooks'

export default function MyInvoicesPage() {
  const [page, setPage] = useState(0)
  const [status, setStatus] = useState('ALL')
  const [period, setPeriod] = useState('')
  const [year, month] = period.split('-').map(Number)
  const filtered = status !== 'ALL' || !!period
  const student = useMyStudent()
  const studentId = student.data?.id
  const invoicesQuery = useInvoices(
    {
      studentId,
      page,
      size: PAGE_SIZE,
      status: status === 'ALL' ? undefined : (status as InvoiceStatus),
      year: period ? year : undefined,
      month: period ? month : undefined,
    },
    studentId !== undefined,
  )
  const { data } = invoicesQuery
  const isLoading = student.isLoading || invoicesQuery.isLoading

  return (
    <>
      <PageHeader
        title="Hóa đơn của tôi"
        description={
          transferConfigured
            ? 'Xem chi tiết tiền phòng, điện, nước và mã VietQR. Hóa đơn được cập nhật sau khi cán bộ KTX xác nhận.'
            : 'Danh sách hóa đơn tiền phòng, điện, nước của bạn. Vui lòng thanh toán tại văn phòng KTX, hóa đơn sẽ được cập nhật sau khi cán bộ xác nhận.'
        }
      />
      {!student.isError && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="sm:w-56">
            <SelectInput
              aria-label="Lọc theo trạng thái hóa đơn"
              value={status}
              onChange={(value) => {
                setStatus(value)
                setPage(0)
              }}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái' },
                ...Object.entries(INVOICE_STATUS_LABELS).map(([value, label]) => ({
                  value,
                  label,
                })),
              ]}
            />
          </div>
          <Input
            className="sm:w-52"
            aria-label="Kỳ hóa đơn"
            type="month"
            min="2000-01"
            max="2100-12"
            value={period}
            onChange={(event) => {
              setPeriod(event.target.value)
              setPage(0)
            }}
          />
          {filtered && (
            <Button
              variant="outline"
              onClick={() => {
                setStatus('ALL')
                setPeriod('')
                setPage(0)
              }}
            >
              Xóa bộ lọc
            </Button>
          )}
        </div>
      )}
      {student.isError ? (
        <StudentProfileNotice error={student.error} />
      ) : invoicesQuery.isError ? (
        <LoadError
          message="Không tải được danh sách hóa đơn."
          onRetry={() => invoicesQuery.refetch()}
        />
      ) : (
        <InvoiceTable
          filtered={filtered}
          data={data}
          isLoading={isLoading || invoicesQuery.isPlaceholderData}
          page={page}
          onPageChange={setPage}
        />
      )}
    </>
  )
}
