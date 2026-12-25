import { expect, studentTest as test } from '../../fixtures'
import { KtxApi } from '../../utils/api'
import { vnd } from '../../utils/data'
import { chooseOption, tableRow } from '../../utils/ui'

test('Hồ sơ và công nợ cá nhân, lọc theo kỳ và trạng thái thanh toán', async ({
  page,
  api,
  studentAccount,
}) => {
  const { student } = studentAccount
  const { room } = await api.createHousing()
  const contract = await api.createActiveContract(student.id, room.id)
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  const bill = await api.generateInvoice(contract, {
    year,
    month,
    electricityOld: 0,
    electricityNew: 10,
    waterOld: 0,
    waterNew: 2,
  })
  const other = await api.createStudentAccount()
  const client = await KtxApi.create(other.token)
  try {
    expect(await client.get('invoices/summary', { studentId: student.id })).toEqual({
      outstandingCount: 0,
      overdueCount: 0,
      outstandingAmount: 0,
      paidAmount: 0,
    })
  } finally {
    await client.dispose()
  }
  await page.goto('/')
  const profile = page.locator('dl')
  await expect(profile).toContainText(student.studentCode)
  await expect(profile).toContainText(student.email!)
  await expect(profile).toContainText(student.faculty!)
  await expect(page.getByText(vnd(bill.totalAmount) + ' chưa thanh toán')).toBeVisible()
  await page.goto('/my-invoices')
  await chooseOption(page, page.getByRole('combobox'), 'Đã thanh toán')
  await expect(page.getByText('Không có hóa đơn phù hợp với bộ lọc')).toBeVisible()
  await chooseOption(page, page.getByRole('combobox'), 'Chưa thanh toán')
  await expect(tableRow(page, bill.invoiceCode)).toBeVisible()
  await page.getByLabel('Kỳ hóa đơn').fill(year - 1 + '-01')
  await expect(page.getByText('Không có hóa đơn phù hợp với bộ lọc')).toBeVisible()
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click()
  await expect(tableRow(page, bill.invoiceCode)).toBeVisible()
  await api.payInvoice(bill.id)
  await page.goto('/')
  await expect(page.getByText(vnd(0) + ' chưa thanh toán')).toBeVisible()
})

test('Lỗi dịch vụ không bị hiển thị thành lịch sử trống và có thể thử lại', async ({ page }) => {
  for (const [path, endpoint, empty] of [
    ['/my-contract', 'contracts', 'Bạn chưa có hợp đồng nội trú nào.'],
    ['/my-invoices', 'invoices', 'Chưa có hóa đơn nào'],
  ]) {
    const url = '**/api/' + endpoint + '?*'
    await page.route(url, (route) => route.fulfill({ status: 503 }))
    await page.goto(path)
    await expect(page.getByRole('alert')).toContainText('Không tải được')
    await expect(page.getByText(empty)).toHaveCount(0)
    await page.unroute(url)
    await page.getByRole('button', { name: 'Thử lại' }).click()
    await expect(page.getByText(empty)).toBeVisible()
  }
})
