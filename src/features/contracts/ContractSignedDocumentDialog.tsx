import { useState } from 'react'
import { Download, FileText, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/format'
import type { Contract } from '@/types'
import {
  useDownloadSignedContract,
  useRemoveSignedContract,
  useUploadSignedContract,
} from './hooks'

const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['doc', 'docx', 'pdf']

function formatFileSize(bytes: number | null | undefined) {
  if (!bytes) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

interface ContractSignedDocumentDialogProps {
  contract: Contract | null
  onOpenChange: (open: boolean) => void
}

function SignedDocumentForm({
  contract,
  onClose,
}: {
  contract: Contract
  onClose: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const uploadMutation = useUploadSignedContract(onClose)
  const removeMutation = useRemoveSignedContract(onClose)
  const downloadMutation = useDownloadSignedContract()

  const handleFileChange = (selected: File | null) => {
    setFile(null)
    setFileError(null)
    if (!selected) return
    const extension = selected.name.split('.').pop()?.toLowerCase() ?? ''
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setFileError('Chỉ hỗ trợ file Word (.doc, .docx) hoặc PDF')
      return
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFileError('File không được vượt quá 10MB')
      return
    }
    setFile(selected)
  }

  const hasSigned = Boolean(contract.signedFileName)

  return (
    <>
      <div className="space-y-4">
        {hasSigned && (
          <div className="flex items-center gap-3 rounded-lg border p-3">
            <FileText className="size-8 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{contract.signedFileName}</div>
              <div className="text-xs text-muted-foreground">
                {formatFileSize(contract.signedFileSize)} · Tải lên lúc{' '}
                {formatDateTime(contract.signedUploadedAt)}
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={downloadMutation.isPending}
              onClick={() => downloadMutation.mutate(contract)}
            >
              <Download />
              Tải về
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={removeMutation.isPending}
              onClick={() =>
                confirmingRemove
                  ? removeMutation.mutate(contract.id)
                  : setConfirmingRemove(true)
              }
            >
              <Trash2 />
              {confirmingRemove ? 'Xác nhận xóa' : 'Xóa'}
            </Button>
          </div>
        )}

        <label
          htmlFor="signed-contract-file"
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center transition-colors hover:bg-muted/50"
        >
          <Upload className="size-8 text-muted-foreground" />
          {file ? (
            <span className="font-medium">{file.name}</span>
          ) : (
            <span className="text-muted-foreground">
              Bấm để chọn file hợp đồng đã ký (.doc, .docx, .pdf – tối đa 10MB)
            </span>
          )}
          <input
            id="signed-contract-file"
            type="file"
            accept=".doc,.docx,.pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf"
            className="sr-only"
            onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
          />
        </label>
        {fileError && <p className="text-sm text-destructive">{fileError}</p>}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Đóng
        </Button>
        <Button
          type="button"
          disabled={!file || uploadMutation.isPending}
          onClick={() => file && uploadMutation.mutate({ id: contract.id, file })}
        >
          <Upload />
          {uploadMutation.isPending
            ? 'Đang tải lên...'
            : hasSigned
              ? 'Thay thế bản đã ký'
              : 'Tải lên'}
        </Button>
      </DialogFooter>
    </>
  )
}

export function ContractSignedDocumentDialog({
  contract,
  onOpenChange,
}: ContractSignedDocumentDialogProps) {
  return (
    <Dialog open={contract !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Bản hợp đồng đã ký</DialogTitle>
          <DialogDescription>
            Hợp đồng {contract?.contractCode}: tải lên bản Word hoặc PDF đã có chữ
            ký của các bên để lưu trữ.
          </DialogDescription>
        </DialogHeader>
        {contract && (
          <SignedDocumentForm
            key={contract.id}
            contract={contract}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
