import { adminTest as test, expect } from '../../fixtures'
import { StudentsPage } from '../../pages/admin/StudentsPage'
import { uid } from '../../utils/data'
import { largeFile, studentImportFile, textFile } from '../../utils/files'
import { dialog, expectToast } from '../../utils/ui'

function importDialog(page: import('@playwright/test').Page) {
  return dialog(page, 'Nhập sinh viên từ Excel')
}

function summaryValue(page: import('@playwright/test').Page, label: string) {
  return importDialog(page)
    .locator('div.rounded-lg.border')
    .filter({ hasText: label })
    .locator('div')
    .first()
}

async function openImport(page: import('@playwright/test').Page) {
  const students = new StudentsPage(page)
  await students.goto()
  await students.importButton.click()
  await expect(importDialog(page)).toBeVisible()
  return importDialog(page)
}

test.describe('Admin - Nhập sinh viên từ Excel', () => {
  test('[TC_IMP_01] Mở hộp thoại nhập Excel, chưa chọn file thì không cho nhập', async ({ page }) => {
    const modal = await openImport(page)
    await expect(modal.getByText('Bấm để chọn file Excel (.xlsx, .xls)')).toBeVisible()
    await expect(modal.getByRole('button', { name: 'Nhập dữ liệu' })).toBeDisabled()
    await expect(modal.getByRole('button', { name: 'Tải file mẫu' })).toBeEnabled()
  })

  test('[TC_IMP_02] Tải file Excel mẫu', async ({ page }) => {
    const modal = await openImport(page)
    const downloadPromise = page.waitForEvent('download')
    await modal.getByRole('button', { name: 'Tải file mẫu' }).click()
    const download = await downloadPromise

    expect(download.suggestedFilename()).toBe('mau-import-sinh-vien.xlsx')
    const path = await download.path()
    const ExcelJS = (await import('exceljs')).default
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.readFile(path)
    const header = workbook.getWorksheet('Sinh viên')!.getRow(1).values as unknown[]
    expect(header.slice(1)).toEqual([
      'Mã SV',
      'Họ và tên',
      'Giới tính',
      'Ngày sinh',
      'Số điện thoại',
      'Email',
      'Khoa',
      'Lớp',
      'Quê quán',
    ])
  })

  test('[TC_IMP_03] Chọn file không phải Excel', async ({ page }) => {
    const modal = await openImport(page)
    await modal.locator('#student-import-file').setInputFiles(textFile('danh-sach.txt'))

    await expect(modal.getByText('Chỉ hỗ trợ file Excel (.xlsx, .xls)')).toBeVisible()
    await expect(modal.getByRole('button', { name: 'Nhập dữ liệu' })).toBeDisabled()
  })

  test('[TC_IMP_04] Chọn file Excel vượt quá 5MB', async ({ page }) => {
    const modal = await openImport(page)
    await modal
      .locator('#student-import-file')
      .setInputFiles(largeFile('qua-lon.xlsx', 5 * 1024 * 1024 + 1, 'application/vnd.ms-excel'))

    await expect(modal.getByText('Dung lượng file tối đa 5MB')).toBeVisible()
    await expect(modal.getByRole('button', { name: 'Nhập dữ liệu' })).toBeDisabled()
  })

  test('[TC_IMP_05] Nhập file Excel hợp lệ', async ({ page, api }) => {
    const prefix = `IM${uid()}`
    const file = await studentImportFile([
      [`${prefix}1`, 'Trần Thị Nhập Một', 'Nữ', '15/03/2004', '0987654321', `${prefix.toLowerCase()}1@ktx.test`, 'CNTT', 'D21CN1', 'Hải Phòng'],
      [`${prefix}2`, 'Lê Văn Nhập Hai', 'Nam', '2003-12-01', '0912000111', `${prefix.toLowerCase()}2@ktx.test`, 'ATTT', 'D21AT1', 'Nam Định'],
    ])
    const modal = await openImport(page)
    await modal.locator('#student-import-file').setInputFiles(file)
    await expect(modal.getByText(file.name)).toBeVisible()
    await modal.getByRole('button', { name: 'Nhập dữ liệu' }).click()

    await expectToast(page, 'Đã nhập 2 sinh viên')
    await expect(summaryValue(page, 'Tổng số dòng')).toHaveText('2')
    await expect(summaryValue(page, 'Thành công')).toHaveText('2')
    await expect(summaryValue(page, 'Lỗi')).toHaveText('0')

    for (const code of [`${prefix}1`, `${prefix}2`]) {
      const student = await api.findStudentByCode(code)
      if (student) api.trackStudent(student.id)
      expect(student).not.toBeNull()
    }
    const first = await api.findStudentByCode(`${prefix}1`)
    expect(first).toMatchObject({ gender: 'FEMALE', dateOfBirth: '2004-03-15', hometown: 'Hải Phòng' })
  })

  test('[TC_IMP_06] File có dòng lỗi: bỏ qua dòng lỗi, vẫn nhập dòng hợp lệ', async ({ page, api }) => {
    const existing = await api.createStudent()
    const prefix = `IE${uid()}`
    const file = await studentImportFile([
      [`${prefix}1`, 'Sinh Viên Hợp Lệ', 'Nam', '01/01/2004', '0911111111', `${prefix.toLowerCase()}@ktx.test`, 'CNTT', 'D21', 'Hà Nội'],
      [`${prefix}2`, null, 'Nam', '01/01/2004', null, null, null, null, null],
      [`${prefix}3`, 'Giới Tính Sai', 'Không rõ', null, null, null, null, null, null],
      [`${prefix}4`, 'Email Sai', 'Nữ', null, null, 'email-sai', null, null, null],
      [`${prefix}1`, 'Trùng Mã Trong File', 'Nam', null, null, null, null, null, null],
      [existing.studentCode, 'Trùng Mã Hệ Thống', 'Nam', null, null, `${prefix.toLowerCase()}.dup@ktx.test`, null, null, null],
    ])
    const modal = await openImport(page)
    await modal.locator('#student-import-file').setInputFiles(file)
    await modal.getByRole('button', { name: 'Nhập dữ liệu' }).click()

    await expectToast(page, 'Đã nhập 1 sinh viên')
    await expectToast(page, '5 dòng không hợp lệ')
    await expect(summaryValue(page, 'Tổng số dòng')).toHaveText('6')
    await expect(summaryValue(page, 'Thành công')).toHaveText('1')
    await expect(summaryValue(page, 'Lỗi')).toHaveText('5')

    const errors = modal.locator('tbody tr')
    await expect(errors).toHaveCount(5)
    await expect(errors.filter({ hasText: `${prefix}2` })).toContainText('Thiếu Họ và tên')
    await expect(errors.filter({ hasText: `${prefix}3` })).toContainText('Giới tính không hợp lệ (Nam / Nữ / Khác)')
    await expect(errors.filter({ hasText: `${prefix}4` })).toContainText('Email không hợp lệ')
    await expect(errors.filter({ hasText: 'Mã SV trùng với dòng 2 trong file' })).toHaveCount(1)
    await expect(errors.filter({ hasText: existing.studentCode })).toContainText('Mã SV đã tồn tại trong hệ thống')

    const imported = await api.findStudentByCode(`${prefix}1`)
    if (imported) api.trackStudent(imported.id)
    expect(imported?.fullName).toBe('Sinh Viên Hợp Lệ')
    expect(await api.findStudentByCode(`${prefix}2`)).toBeNull()
  })

  test('[TC_IMP_07] File Excel chỉ có dòng tiêu đề', async ({ page }) => {
    const file = await studentImportFile([])
    const modal = await openImport(page)
    await modal.locator('#student-import-file').setInputFiles(file)
    await modal.getByRole('button', { name: 'Nhập dữ liệu' }).click()

    await expectToast(page, 'File Excel không có dòng dữ liệu nào')
  })

  test('[TC_IMP_08] Đóng hộp thoại sẽ xóa file đã chọn và kết quả', async ({ page }) => {
    const file = await studentImportFile([])
    const modal = await openImport(page)
    await modal.locator('#student-import-file').setInputFiles(file)
    await expect(modal.getByText(file.name)).toBeVisible()
    await modal.getByRole('button', { name: 'Đóng', exact: true }).click()
    await expect(modal).toBeHidden()

    await page.getByRole('button', { name: 'Nhập Excel' }).click()
    await expect(importDialog(page).getByText('Bấm để chọn file Excel (.xlsx, .xls)')).toBeVisible()
    await expect(importDialog(page).getByRole('button', { name: 'Nhập dữ liệu' })).toBeDisabled()
  })
})
