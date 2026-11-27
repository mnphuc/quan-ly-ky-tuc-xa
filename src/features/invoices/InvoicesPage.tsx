import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { SelectInput } from '@/components/common/SelectInput'
import { Button } from '@/components/ui/button'
import { INVOICE_STATUS_LABELS, PAGE_SIZE } from '@/lib/constants'
import type { Contract, InvoiceStatus } from '@/types'
import { useActiveContracts } from '../contracts/hooks'
import { useAllRooms } from '../rooms/hooks'
import { useAllStudents } from '../students/hooks'
import { InvoiceGenerateDialog } from './InvoiceGenerateDialog'
import { InvoiceTable } from './InvoiceTable'
import { useInvoices } from './hooks'

const ALL = 'ALL'

const statusFilterOptions = [
  { value: ALL, label: 'Tất cả trạng thái' },
  ...Object.entries(INVOICE_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
]

export default function InvoicesPage() {
  const [statusFilter, setStatusFilter] = useState(ALL)
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)

  const { data, isLoading } = useInvoices({
    status: statusFilter === ALL ? undefined : (statusFilter as InvoiceStatus),
    page,
    size: PAGE_SIZE,
  })
  const { data: students = [] } = useAllStudents()
  const { data: rooms = [] } = useAllRooms()
  const { data: contracts = [] } = useActiveContracts()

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
      <div className="w-full sm:w-56">
        <SelectInput
          value={statusFilter}
          onChange={(value) => {
            setStatusFilter(value)
            setPage(0)
          }}
          options={statusFilterOptions}
        />
      </div>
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
