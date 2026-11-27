import { useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { PAGE_SIZE } from '@/lib/constants'
import { InvoiceTable } from './InvoiceTable'
import { useInvoices } from './hooks'

export default function MyInvoicesPage() {
  const [page, setPage] = useState(0)
  const { data, isLoading } = useInvoices({ page, size: PAGE_SIZE })

  return (
    <>
      <PageHeader
        title="Hóa đơn của tôi"
        description="Danh sách hóa đơn tiền phòng, điện, nước của bạn"
      />
      <InvoiceTable
        data={data}
        isLoading={isLoading}
        page={page}
        onPageChange={setPage}
      />
    </>
  )
}
