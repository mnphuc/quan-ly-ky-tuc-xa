import { adminTest as test, expect } from '../../fixtures'
import { StudentsPage } from '../../pages/admin/StudentsPage'
import { isoDate, studentData, uid, viDate } from '../../utils/data'
import { confirm, expectToast, fieldError, rowAction, tableRow } from '../../utils/ui'

test.describe('Admin - Quản lý sinh viên', () => {
  test('[TC_STU_01] Hiển thị danh sách sinh viên với đầy đủ cột', async ({ page, api }) => {
    const student = await api.createStudent()
    const students = new StudentsPage(page)
    await students.goto()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sinh viên')
    for (const header of ['Mã SV', 'Họ và tên', 'Giới tính', 'Ngày sinh', 'Điện thoại', 'Khoa', 'Lớp']) {
      await expect(page.getByRole('columnheader', { name: header, exact: true })).toBeVisible()
    }
    await expect(page.getByText(/\d+ bản ghi · Trang 1 \/ \d+/)).toBeVisible()

    const row = await students.row(student.studentCode)
    await expect(row).toContainText(student.fullName)
    await expect(row).toContainText('Nam')
    await expect(row).toContainText(viDate(student.dateOfBirth!))
    await expect(row).toContainText(student.phone!)
  })

  test('[TC_STU_02] Thêm sinh viên mới với dữ liệu hợp lệ', async ({ page, api }) => {
    const data = studentData({ gender: 'FEMALE' })
    const students = new StudentsPage(page)
    await students.goto()
    await students.addButton.click()
    await expect(students.formDialog()).toContainText('Thêm sinh viên')
    await students.fillForm(data)
    await students.submit()

    await expectToast(page, 'Thêm sinh viên thành công')
    await expect(students.formDialog()).toBeHidden()
    const created = await api.findStudentByCode(data.studentCode)
    if (created) api.trackStudent(created.id)
    expect(created).not.toBeNull()
    expect(created).toMatchObject({ fullName: data.fullName, gender: 'FEMALE', email: data.email })

    const row = await students.row(data.studentCode)
    await expect(row).toContainText(data.fullName)
    await expect(row).toContainText('Nữ')
  })

  test('[TC_STU_03] Bỏ trống các trường bắt buộc khi thêm sinh viên', async ({ page }) => {
    const students = new StudentsPage(page)
    await students.goto()
    await students.addButton.click()
    await students.formDialog().locator('#email').fill('')
    await students.submit()

    const form = students.formDialog()
    for (const message of [
      'Vui lòng nhập mã sinh viên',
      'Vui lòng nhập họ tên',
      'Vui lòng chọn giới tính',
      'Vui lòng chọn ngày sinh',
      'Số điện thoại không hợp lệ',
      'Email không hợp lệ',
      'Vui lòng nhập khoa',
      'Vui lòng nhập lớp',
      'Vui lòng nhập quê quán',
    ]) {
      await expect(fieldError(form, message)).toBeVisible()
    }
    await expect(form).toBeVisible()
  })

  test('[TC_STU_04] Số điện thoại sai định dạng', async ({ page }) => {
    const students = new StudentsPage(page)
    await students.goto()
    await students.addButton.click()
    await students.fillForm(studentData({ phone: '12345' }))
    await students.submit()

    await expect(fieldError(students.formDialog(), 'Số điện thoại không hợp lệ')).toBeVisible()
    await expect(students.formDialog()).toBeVisible()
  })

  test('[TC_STU_05] Email sai định dạng', async ({ page }) => {
    const students = new StudentsPage(page)
    await students.goto()
    await students.addButton.click()
    await students.fillForm(studentData({ email: 'sinhvien@ktx' }))
    await students.submit()

    await expect(fieldError(students.formDialog(), 'Email không hợp lệ')).toBeVisible()
    await expect(students.formDialog()).toBeVisible()
  })

  test('[TC_STU_06] Ngày sinh không được ở tương lai', async ({ page }) => {
    const students = new StudentsPage(page)
    await students.goto()
    await students.addButton.click()
    await students.fillForm(studentData({ dateOfBirth: isoDate(1) }))
    await students.submit()

    await expect(fieldError(students.formDialog(), 'Ngày sinh phải ở trong quá khứ')).toBeVisible()
  })

  test('[TC_STU_07] Không cho phép trùng mã sinh viên', async ({ page, api }) => {
    const existing = await api.createStudent()
    const students = new StudentsPage(page)
    await students.goto()
    await students.addButton.click()
    await students.fillForm(studentData({ studentCode: existing.studentCode }))
    await students.submit()

    await expectToast(page, 'Student code already exists')
    await expect(students.formDialog()).toBeVisible()
  })

  test('[TC_STU_08] Tìm kiếm sinh viên theo mã sinh viên', async ({ page, api }) => {
    const target = await api.createStudent()
    await api.createStudent()
    const students = new StudentsPage(page)
    await students.goto()
    await students.searchFor(target.studentCode)

    await expect(page.locator('tbody tr')).toHaveCount(1)
    await expect(tableRow(page, target.studentCode)).toContainText(target.fullName)
  })

  test('[TC_STU_09] Tìm kiếm sinh viên theo họ tên không phân biệt hoa thường', async ({ page, api }) => {
    const target = await api.createStudent({ fullName: `Nguyễn Văn Tìm Kiếm ${uid()}` })
    const students = new StudentsPage(page)
    await students.goto()
    await students.searchFor(target.fullName.toUpperCase())

    await expect(tableRow(page, target.studentCode)).toBeVisible()
  })

  test('[TC_STU_10] Tìm kiếm không có kết quả', async ({ page }) => {
    const students = new StudentsPage(page)
    await students.goto()
    await students.searchFor(`KHONG-TON-TAI-${uid()}`)

    await expect(page.getByText('Không tìm thấy sinh viên phù hợp')).toBeVisible()
    await expect(page.locator('tbody tr')).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Sau' })).toBeHidden()
  })

  test('[TC_STU_11] Cập nhật thông tin sinh viên', async ({ page, api }) => {
    const student = await api.createStudent()
    const students = new StudentsPage(page)
    await students.goto()
    const row = await students.row(student.studentCode)
    await rowAction(page, row, 'Chỉnh sửa')

    const form = students.formDialog()
    await expect(form).toContainText('Cập nhật sinh viên')
    await expect(form.locator('#studentCode')).toHaveValue(student.studentCode)
    await expect(form.locator('#fullName')).toHaveValue(student.fullName)
    await expect(form.locator('#dateOfBirth')).toHaveValue(student.dateOfBirth!)

    const newName = `${student.fullName} Đã Sửa`
    await students.fillForm({ fullName: newName, className: 'D21CQAT02' })
    await students.submit()

    await expectToast(page, 'Cập nhật sinh viên thành công')
    await expect(tableRow(page, student.studentCode)).toContainText(newName)
    await expect(tableRow(page, student.studentCode)).toContainText('D21CQAT02')
  })

  test('[TC_STU_12] Xóa sinh viên', async ({ page, api }) => {
    const student = await api.createStudent()
    const students = new StudentsPage(page)
    await students.goto()
    const row = await students.row(student.studentCode)
    await rowAction(page, row, 'Xóa')
    await expect(page.getByText(`Bạn có chắc chắn muốn xóa sinh viên ${student.fullName}?`)).toBeVisible()
    await confirm(page, 'Xóa sinh viên', 'Xóa')

    await expectToast(page, 'Đã xóa sinh viên')
    await expect(tableRow(page, student.studentCode)).toHaveCount(0)
    expect(await api.findStudentByCode(student.studentCode)).toBeNull()
  })

  test('[TC_STU_13] Hủy thao tác xóa sinh viên', async ({ page, api }) => {
    const student = await api.createStudent()
    const students = new StudentsPage(page)
    await students.goto()
    const row = await students.row(student.studentCode)
    await rowAction(page, row, 'Xóa')
    await page.getByRole('dialog').getByRole('button', { name: 'Hủy' }).click()

    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(tableRow(page, student.studentCode)).toBeVisible()
    expect(await api.findStudentByCode(student.studentCode)).not.toBeNull()
  })

  test('[TC_STU_14] Phân trang danh sách sinh viên (10 bản ghi / trang)', async ({ page, api }) => {
    const prefix = `PG${uid()}`
    for (let i = 0; i < 12; i += 1) {
      await api.createStudent({ studentCode: `${prefix}${String(i).padStart(2, '0')}` })
    }
    const students = new StudentsPage(page)
    await students.goto()
    await students.searchFor(prefix)

    await expect(page.getByText('12 bản ghi · Trang 1 / 2')).toBeVisible()
    await expect(page.locator('tbody tr')).toHaveCount(10)
    await expect(page.getByRole('button', { name: 'Trước' })).toBeDisabled()

    await page.getByRole('button', { name: 'Sau' }).click()
    await expect(page.getByText('12 bản ghi · Trang 2 / 2')).toBeVisible()
    await expect(page.locator('tbody tr')).toHaveCount(2)
    await expect(page.getByRole('button', { name: 'Sau' })).toBeDisabled()

    await page.getByRole('button', { name: 'Trước' }).click()
    await expect(page.getByText('12 bản ghi · Trang 1 / 2')).toBeVisible()
  })

  test('[TC_STU_15] Mã sinh viên vượt quá 30 ký tự', async ({ page }) => {
    const students = new StudentsPage(page)
    await students.goto()
    await students.addButton.click()
    await students.fillForm(studentData({ studentCode: 'X'.repeat(31) }))
    await students.submit()

    await expect(fieldError(students.formDialog(), 'Mã sinh viên tối đa 30 ký tự')).toBeVisible()
  })
})
