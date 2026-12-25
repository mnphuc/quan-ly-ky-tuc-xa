import { useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { StudentProfileNotice } from '@/components/common/StudentProfileNotice'
import { PAGE_SIZE } from '@/lib/constants'
import { useMyStudent } from '../students/hooks'
import { InvoiceTable } from './InvoiceTable'
import { transferConfigured } from './transfer'
import { useInvoices } from './hooks'

export default function MyInvoicesPage() {
  const [page, setPage] = useState(0)
  const student = useMyStudent()
  const studentId = student.data?.id
  const invoicesQuery = useInvoices(
    { studentId, page, size: PAGE_SIZE },
    studentId !== undefined,
  )
  const { data } = invoicesQuery
  const isLoading = student.isLoading || invoicesQuery.isLoading

  return (
    <>
      <PageHeader
        title="Hóa đơn của tôi"
        description={transferConfigured
          ? 'Xem chi tiết tiền phòng, điện, nước và mã VietQR. Hóa đơn được cập nhật sau khi cán bộ KTX xác nhận.'
          : 'Danh sách hóa đơn tiền phòng, điện, nước của bạn. Vui lòng thanh toán tại văn phòng KTX, hóa đơn sẽ được cập nhật sau khi cán bộ xác nhận.'}
      />
      {student.isError ? (
        <StudentProfileNotice error={student.error} />
      ) : (
        <InvoiceTable
          data={data}
          isLoading={isLoading}
          page={page}
          onPageChange={setPage}
        />
      )}
    </>
  )
}
