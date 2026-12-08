import ExcelJS from 'exceljs'

export interface FilePayload {
  name: string
  mimeType: string
  buffer: Buffer
}

export const IMPORT_HEADERS = [
  'Mã SV',
  'Họ và tên',
  'Giới tính',
  'Ngày sinh',
  'Số điện thoại',
  'Email',
  'Khoa',
  'Lớp',
  'Quê quán',
]

export type ImportRow = Array<string | number | null>

export async function studentImportFile(
  rows: ImportRow[],
  name = 'import-sinh-vien.xlsx',
): Promise<FilePayload> {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Sinh viên')
  sheet.addRow(IMPORT_HEADERS)
  for (const row of rows) sheet.addRow(row)
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer())
  return {
    name,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer,
  }
}

export function pdfFile(name = 'hop-dong-da-ky.pdf'): FilePayload {
  const content = [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj',
    'trailer << /Root 1 0 R >>',
    '%%EOF',
  ].join('\n')
  return { name, mimeType: 'application/pdf', buffer: Buffer.from(content) }
}

export function textFile(name = 'ghi-chu.txt'): FilePayload {
  return { name, mimeType: 'text/plain', buffer: Buffer.from('Không phải file hợp lệ') }
}

export function largeFile(name: string, sizeInBytes: number, mimeType: string): FilePayload {
  return { name, mimeType, buffer: Buffer.alloc(sizeInBytes, 1) }
}
