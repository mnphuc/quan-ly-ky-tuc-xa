import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput } from '@/components/common/SearchInput'
import { Button } from '@/components/ui/button'
import { useDebounce } from '@/hooks/useDebounce'
import { PAGE_SIZE } from '@/lib/constants'
import type { Contract } from '@/types'
import { useAllContracts } from '../contracts/hooks'
import { useAllRooms } from '../rooms/hooks'
import { useAllStudents } from '../students/hooks'
import { InvoiceGenerateDialog } from './InvoiceGenerateDialog'
import { InvoiceTable } from './InvoiceTable'
import { useInvoices } from './hooks'

export default function InvoicesPage() {
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)

  const debouncedKeyword = useDebounce(keyword)
  const { data, isLoading } = useInvoices({
    keyword: debouncedKeyword || undefined,
    page,
    size: PAGE_SIZE,
  })
  const { data: students = [] } = useAllStudents()
  const { data: rooms = [] } = useAllRooms()
  const { data: contracts = [] } = useAllContracts()

  const studentMap = useMemo(
    () => new Map(students.map((student) => [student.id, student])),
    [students],
  )
  const roomMap = useMemo(
    () => new Map(rooms.map((room) => [room.id, room])),
    [rooms],
  )

  const getContractLabel = (contract: Contract) => {
    const student = studentMap.get(contract.studentId)
    const room = roomMap.get(contract.roomId)
    return `${contract.contractCode} - ${student?.fullName ?? `#${contract.studentId}`} - ${room ? `${room.buildingName} ${room.roomNumber}` : `#${contract.roomId}`}`
  }

  return (
    <>
      <PageHeader
        title="Hóa đơn"
        description="Quản lý hóa đơn tiền phòng, điện, nước hàng tháng"
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus />
            Tạo hóa đơn
          </Button>
        }
      />
      <SearchInput
        value={keyword}
        onChange={(value) => {
          setKeyword(value)
          setPage(0)
        }}
        placeholder="Tìm theo mã hóa đơn..."
      />
      <InvoiceTable
        data={data}
        isLoading={isLoading}
        page={page}
        onPageChange={setPage}
        showStudent
        getStudentName={(invoice) =>
          studentMap.get(invoice.studentId)?.fullName ?? `#${invoice.studentId}`
        }
        getRoomName={(invoice) => {
          const room = roomMap.get(invoice.roomId)
          return room ? `${room.buildingName} - ${room.roomNumber}` : `#${invoice.roomId}`
        }}
      />
      <InvoiceGenerateDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        contracts={contracts}
        getContractLabel={getContractLabel}
      />
    </>
  )
}
