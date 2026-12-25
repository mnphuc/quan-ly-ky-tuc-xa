import { useRef, useState } from 'react'
import { Download, FileSpreadsheet, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { StudentImportResult } from '@/types'
import { useDownloadImportTemplate, useImportStudents } from './hooks'

const MAX_FILE_SIZE = 5 * 1024 * 1024

interface StudentImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function ImportSummary({ result }: { result: StudentImportResult }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border p-3">
          <div className="text-2xl font-semibold">{result.totalRows}</div>
          <div className="text-muted-foreground">Tổng số dòng</div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-2xl font-semibold text-emerald-600">
            {result.successCount}
          </div>
          <div className="text-muted-foreground">Thành công</div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-2xl font-semibold text-destructive">
            {result.failedCount}
          </div>
          <div className="text-muted-foreground">Lỗi</div>
        </div>
      </div>
      {result.errors.length > 0 && (
        <div className="max-h-72 overflow-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Dòng</TableHead>
                <TableHead className="w-32">Mã SV</TableHead>
                <TableHead>Lỗi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.errors.map((error) => (
                <TableRow key={error.row}>
                  <TableCell>{error.row}</TableCell>
                  <TableCell className="font-medium">
                    {error.studentCode ?? '-'}
                  </TableCell>
                  <TableCell className="whitespace-normal text-destructive">
                    {error.message}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

export function StudentImportDialog({
  open,
  onOpenChange,
}: StudentImportDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const importMutation = useImportStudents()
  const templateMutation = useDownloadImportTemplate()
  const result = importMutation.data

  const reset = () => {
    setFile(null)
    setFileError(null)
    importMutation.reset()
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleOpenChange = (next: boolean) => {
    if (!next && importMutation.isPending) return
    if (!next) reset()
    onOpenChange(next)
  }

  const handleFileChange = (selected: File | null) => {
    importMutation.reset()
    setFileError(null)
    setFile(null)
    if (!selected) return
    if (!/\.(xlsx|xls)$/i.test(selected.name)) {
      setFileError('Chỉ hỗ trợ file Excel (.xlsx, .xls)')
      return
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFileError('Dung lượng file tối đa 5MB')
      return
    }
    setFile(selected)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-6 [--dialog-p:--spacing(6)] sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Nhập sinh viên từ Excel</DialogTitle>
          <DialogDescription>
            Tải file mẫu, điền danh sách sinh viên rồi chọn file để nhập. Các dòng
            lỗi sẽ được bỏ qua, các dòng hợp lệ vẫn được nhập. Mỗi sinh viên được tạo
            tài khoản với tên đăng nhập là mã SV. Quản trị viên cấp mã đặt mật khẩu tại mục Người dùng.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={templateMutation.isPending}
            onClick={() => templateMutation.mutate()}
          >
            <Download />
            {templateMutation.isPending ? 'Đang tải...' : 'Tải file mẫu'}
          </Button>

          <label
            htmlFor="student-import-file"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center transition-colors hover:bg-muted/50"
          >
            <FileSpreadsheet className="size-8 text-muted-foreground" />
            {file ? (
              <span className="font-medium">{file.name}</span>
            ) : (
              <span className="text-muted-foreground">
                Bấm để chọn file Excel (.xlsx, .xls)
              </span>
            )}
            <input
              ref={inputRef}
              id="student-import-file"
              type="file"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              className="sr-only"
              onChange={(event) =>
                handleFileChange(event.target.files?.[0] ?? null)
              }
            />
          </label>
          {fileError && <p className="text-destructive">{fileError}</p>}

          {result && <ImportSummary result={result} />}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={importMutation.isPending}
            onClick={() => handleOpenChange(false)}
          >
            Đóng
          </Button>
          <Button
            type="button"
            disabled={!file || !!result || importMutation.isPending}
            onClick={() => file && importMutation.mutate(file)}
          >
            <Upload />
            {importMutation.isPending ? 'Đang nhập...' : 'Nhập dữ liệu'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
