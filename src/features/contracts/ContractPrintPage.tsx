import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, FileDown, Printer, RotateCcw } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { roomsApi } from '@/api/rooms'
import { studentsApi } from '@/api/students'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { GENDER_LABELS, ROOM_TYPE_LABELS } from '@/lib/constants'
import { saveBlob } from '@/lib/download'
import { formatCurrency, formatDate } from '@/lib/format'
import { currencyInWords } from '@/lib/number-to-words'
import type { Contract, Room, Student } from '@/types'
import { useContract } from './hooks'

const CONTRACT_CSS = `
.contract-doc { font-family: 'Times New Roman', Times, serif; font-size: 13pt; line-height: 1.5; color: #000; }
.contract-doc p { margin: 0 0 6pt 0; text-align: justify; }
.contract-doc table { width: 100%; border-collapse: collapse; }
.contract-doc td { vertical-align: top; padding: 0; }
.contract-doc .center { text-align: center; }
.contract-doc .right { text-align: right; }
.contract-doc .bold { font-weight: bold; }
.contract-doc .italic { font-style: italic; }
.contract-doc .title { font-size: 15pt; font-weight: bold; text-align: center; margin: 18pt 0 0 0; }
.contract-doc .subtitle { text-align: center; margin: 0 0 12pt 0; }
.contract-doc .section { font-weight: bold; margin: 10pt 0 4pt 0; }
.contract-doc .info td { padding: 1pt 0; }
.contract-doc .info td.label { width: 42%; }
.contract-doc .signature td { text-align: center; padding-top: 18pt; }
.contract-doc .signature .space { height: 80pt; }
`

const SHEET_CSS = `
.contract-sheet { width: 210mm; min-height: 297mm; margin: 0 auto; padding: 20mm 20mm 20mm 25mm; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.15); outline: none; }
.contract-sheet:focus { box-shadow: 0 0 0 2px #93c5fd; }
@page { size: A4; margin: 20mm 20mm 20mm 25mm; }
@media print {
  html, body { background: #fff !important; }
  .no-print { display: none !important; }
  .print-root { padding: 0 !important; background: #fff !important; }
  .contract-sheet { width: auto; min-height: 0; margin: 0; padding: 0; box-shadow: none !important; }
}
`

const BLANK = '…………………………………'

function show(value: string | null | undefined) {
  return value && value.trim() ? value : BLANK
}

function todayLine() {
  const now = new Date()
  return `Hôm nay, ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <tr>
      <td className="label">{label}</td>
      <td>{value}</td>
    </tr>
  )
}

function ContractDocument({
  contract,
  student,
  room,
}: {
  contract: Contract
  student: Student | undefined
  room: Room | undefined
}) {
  const buildingName = room?.buildingName ?? contract.buildingName
  const roomNumber = room?.roomNumber ?? contract.roomNumber

  return (
    <div className="contract-doc">
      <table>
        <tbody>
          <tr>
            <td className="center" style={{ width: '42%' }}>
              <div className="bold">BAN QUẢN LÝ KÝ TÚC XÁ</div>
              <div>Số: {contract.contractCode}</div>
            </td>
            <td className="center">
              <div className="bold">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
              <div className="bold">Độc lập – Tự do – Hạnh phúc</div>
              <div>―――――――――――</div>
            </td>
          </tr>
        </tbody>
      </table>

      <p className="title">HỢP ĐỒNG THUÊ CHỖ Ở KÝ TÚC XÁ</p>
      <p className="subtitle italic">(Mã hợp đồng: {contract.contractCode})</p>

      <p className="italic">
        Căn cứ Bộ luật Dân sự năm 2015 và nội quy Ký túc xá hiện hành;
      </p>
      <p className="italic">Căn cứ nhu cầu và khả năng của các bên.</p>
      <p>{todayLine()}, tại Văn phòng Ban Quản lý Ký túc xá, chúng tôi gồm:</p>

      <p className="section">BÊN CHO THUÊ (BÊN A): BAN QUẢN LÝ KÝ TÚC XÁ</p>
      <table className="info">
        <tbody>
          <InfoRow label="Đại diện:" value={BLANK} />
          <InfoRow label="Chức vụ:" value={BLANK} />
          <InfoRow label="Địa chỉ:" value={BLANK} />
          <InfoRow label="Điện thoại:" value={BLANK} />
        </tbody>
      </table>

      <p className="section">BÊN THUÊ (BÊN B): SINH VIÊN</p>
      <table className="info">
        <tbody>
          <InfoRow
            label="Họ và tên:"
            value={show(student?.fullName ?? contract.studentName)}
          />
          <InfoRow
            label="Mã sinh viên:"
            value={show(student?.studentCode ?? contract.studentCode)}
          />
          <InfoRow
            label="Giới tính:"
            value={student ? GENDER_LABELS[student.gender] : BLANK}
          />
          <InfoRow
            label="Ngày sinh:"
            value={student?.dateOfBirth ? formatDate(student.dateOfBirth) : BLANK}
          />
          <InfoRow
            label="Khoa / Lớp:"
            value={
              student?.faculty || student?.className
                ? [student?.faculty, student?.className].filter(Boolean).join(' / ')
                : BLANK
            }
          />
          <InfoRow label="Quê quán:" value={show(student?.hometown)} />
          <InfoRow label="Điện thoại:" value={show(student?.phone)} />
          <InfoRow label="Email:" value={show(student?.email)} />
          <InfoRow label="Số CCCD:" value={BLANK} />
        </tbody>
      </table>

      <p>Hai bên thống nhất ký kết hợp đồng thuê chỗ ở với các điều khoản sau:</p>

      <p className="section">Điều 1. Nội dung hợp đồng</p>
      <p>
        Bên A đồng ý cho Bên B thuê một chỗ ở tại phòng {show(roomNumber)}, tòa{' '}
        {show(buildingName)}
        {room ? `, tầng ${room.floor}, loại phòng ${ROOM_TYPE_LABELS[room.roomType]}, sức chứa ${room.capacity} người` : ''}
        .
      </p>
      <p>
        Thời hạn thuê: từ ngày {formatDate(contract.startDate)} đến ngày{' '}
        {formatDate(contract.endDate)}.
      </p>

      <p className="section">Điều 2. Giá thuê, tiền đặt cọc và phương thức thanh toán</p>
      <p>
        1. Giá thuê chỗ ở: {formatCurrency(contract.monthlyFee)}/tháng (Bằng chữ:{' '}
        {currencyInWords(contract.monthlyFee)}).
      </p>
      <p>
        2. Tiền đặt cọc: {formatCurrency(contract.deposit)} (Bằng chữ:{' '}
        {currencyInWords(contract.deposit)}). Tiền đặt cọc được hoàn trả khi kết
        thúc hợp đồng sau khi trừ các khoản Bên B còn nợ hoặc phải bồi thường (nếu
        có).
      </p>
      <p>
        3. Tiền điện, nước được tính theo chỉ số công tơ thực tế của phòng và chia
        đều cho số người ở trong phòng; phí dịch vụ theo quy định của Ký túc xá.
      </p>
      <p>
        4. Bên B thanh toán hóa đơn hằng tháng đúng hạn ghi trên hóa đơn bằng tiền
        mặt tại Văn phòng Ban Quản lý hoặc thanh toán trực tuyến trên hệ thống.
      </p>

      <p className="section">Điều 3. Quyền và nghĩa vụ của Bên A</p>
      <p>1. Bàn giao chỗ ở và trang thiết bị trong phòng cho Bên B đúng thời hạn.</p>
      <p>2. Bảo đảm điện, nước sinh hoạt, an ninh trật tự và vệ sinh chung.</p>
      <p>
        3. Thu tiền thuê, tiền điện nước và các khoản phí theo đúng thỏa thuận.
      </p>
      <p>
        4. Có quyền chấm dứt hợp đồng nếu Bên B vi phạm nghiêm trọng nội quy Ký túc
        xá hoặc không thanh toán quá thời hạn quy định.
      </p>

      <p className="section">Điều 4. Quyền và nghĩa vụ của Bên B</p>
      <p>1. Được sử dụng chỗ ở và trang thiết bị chung theo đúng mục đích.</p>
      <p>
        2. Chấp hành nghiêm nội quy Ký túc xá, giữ gìn vệ sinh và tài sản chung; bồi
        thường nếu làm hư hỏng, mất mát tài sản.
      </p>
      <p>3. Thanh toán đầy đủ, đúng hạn các khoản tiền theo Điều 2.</p>
      <p>
        4. Không tự ý chuyển nhượng, cho người khác ở thay hoặc chuyển phòng khi
        chưa được Bên A đồng ý.
      </p>

      <p className="section">Điều 5. Chấm dứt hợp đồng</p>
      <p>Hợp đồng chấm dứt trong các trường hợp sau:</p>
      <p>1. Hết thời hạn thuê mà hai bên không gia hạn.</p>
      <p>
        2. Hai bên thỏa thuận chấm dứt trước thời hạn; Bên B phải báo trước ít nhất
        15 ngày.
      </p>
      <p>3. Một trong hai bên vi phạm nghĩa vụ đã cam kết trong hợp đồng.</p>

      <p className="section">Điều 6. Điều khoản chung</p>
      <p>
        Hai bên cam kết thực hiện đúng các điều khoản trên. Mọi tranh chấp phát sinh
        được giải quyết trên tinh thần thương lượng. Hợp đồng có hiệu lực kể từ ngày
        ký, được lập thành 02 bản có giá trị pháp lý như nhau, mỗi bên giữ 01 bản.
      </p>

      <table className="signature">
        <tbody>
          <tr>
            <td style={{ width: '50%' }}>
              <div className="bold">ĐẠI DIỆN BÊN A</div>
              <div className="italic">(Ký, ghi rõ họ tên, đóng dấu)</div>
              <div className="space" />
            </td>
            <td>
              <div className="bold">BÊN B</div>
              <div className="italic">(Ký, ghi rõ họ tên)</div>
              <div className="space" />
              <div className="bold">{student?.fullName ?? contract.studentName ?? ''}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function buildWordDocument(title: string, bodyHtml: string) {
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${title}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>
@page WordSection { size: 21cm 29.7cm; margin: 2cm 2cm 2cm 2.5cm; }
div.WordSection { page: WordSection; }
${CONTRACT_CSS}
</style>
</head>
<body><div class="WordSection">${bodyHtml}</div></body>
</html>`
}

const STATIC_QUERY = {
  staleTime: Infinity,
  refetchOnWindowFocus: false,
} as const

export default function ContractPrintPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const contractId = Number(id)
  const sheetRef = useRef<HTMLDivElement>(null)
  const [revision, setRevision] = useState(0)

  const contractQuery = useContract(Number.isNaN(contractId) ? undefined : contractId)
  const contract = contractQuery.data
  const studentQuery = useQuery({
    queryKey: ['students', 'detail', contract?.studentId],
    queryFn: () => studentsApi.get(contract!.studentId),
    enabled: contract !== undefined,
    ...STATIC_QUERY,
  })
  const roomQuery = useQuery({
    queryKey: ['rooms', 'detail', contract?.roomId],
    queryFn: () => roomsApi.get(contract!.roomId),
    enabled: contract !== undefined,
    ...STATIC_QUERY,
  })

  const loading =
    contractQuery.isLoading || studentQuery.isLoading || roomQuery.isLoading

  const sheet = useMemo(
    () =>
      contract && !loading ? (
        <div
          key={revision}
          ref={sheetRef}
          className="contract-sheet"
          contentEditable
          suppressContentEditableWarning
          spellCheck={false}
        >
          <ContractDocument
            contract={contract}
            student={studentQuery.data}
            room={roomQuery.data}
          />
        </div>
      ) : null,
    [contract, loading, revision, studentQuery.data, roomQuery.data],
  )

  const handleDownloadWord = () => {
    if (!contract || !sheetRef.current) return
    const html = buildWordDocument(
      `Hợp đồng ${contract.contractCode}`,
      sheetRef.current.innerHTML,
    )
    saveBlob(
      new Blob(['﻿', html], { type: 'application/msword' }),
      `hop-dong-${contract.contractCode}.doc`,
    )
  }

  return (
    <div className="print-root min-h-svh bg-muted/40 pb-10">
      <style>{CONTRACT_CSS + SHEET_CSS}</style>
      <div className="no-print sticky top-0 z-10 mb-6 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/contracts')}>
            <ArrowLeft />
            Quay lại
          </Button>
          <div className="mr-auto hidden text-sm text-muted-foreground md:block">
            Bấm vào nội dung hợp đồng để chỉnh sửa trước khi in.
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={!sheet}
            onClick={() => setRevision((value) => value + 1)}
          >
            <RotateCcw />
            Khôi phục mẫu
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!sheet}
            onClick={handleDownloadWord}
          >
            <FileDown />
            Tải file Word
          </Button>
          <Button size="sm" disabled={!sheet} onClick={() => window.print()}>
            <Printer />
            In hợp đồng
          </Button>
        </div>
      </div>

      {contractQuery.isError ? (
        <div className="no-print py-20 text-center text-muted-foreground">
          Không tìm thấy hợp đồng.
        </div>
      ) : loading ? (
        <div className="no-print mx-auto max-w-[210mm] space-y-3 px-4">
          <Skeleton className="h-[297mm] w-full" />
        </div>
      ) : (
        sheet
      )}
    </div>
  )
}
