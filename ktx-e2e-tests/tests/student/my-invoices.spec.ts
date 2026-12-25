import { expect, studentTest as test } from '../../fixtures'
import type { KtxApi, StudentAccount } from '../../utils/api'
import { SERVICE_FEE, WATER_PRICE, electricityFee, vnd } from '../../utils/data'
import { env } from '../../utils/env'
import { dialog, rowAction, rowActionItems, tableRow } from '../../utils/ui'

const now = new Date()
const MONTH = now.getMonth() + 1
const YEAR = now.getFullYear()

async function seedInvoice(api: KtxApi, account: StudentAccount, electricity = 80, water = 4) {
  const { room } = await api.createHousing({}, { pricePerMonth: 500000 })
  const contract = await api.createActiveContract(account.student.id, room.id)
  const invoice = await api.generateInvoice(contract, {
    month: MONTH,
    year: YEAR,
    electricityOld: 0,
    electricityNew: electricity,
    waterOld: 0,
    waterNew: water,
  })
  return { room, contract, invoice }
}

test.describe('Sinh viên - Hóa đơn của tôi', () => {
  test('[TC_SINV_01] Sinh viên chưa có hóa đơn', async ({ page }) => {
    await page.goto('/my-invoices')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hóa đơn của tôi')
    await expect(page.getByText('Chưa có hóa đơn nào')).toBeVisible()
  })

  test('[TC_SINV_02] Danh sách hóa đơn của tôi, không hiển thị cột Sinh viên', async ({ page, api, studentAccount }) => {
    const { room, invoice } = await seedInvoice(api, studentAccount)
    await page.goto('/my-invoices')

    for (const header of ['Mã hóa đơn', 'Phòng', 'Kỳ', 'Tổng tiền', 'Hạn thanh toán', 'Trạng thái']) {
      await expect(page.getByRole('columnheader', { name: header, exact: true })).toBeVisible()
    }
    await expect(page.getByRole('columnheader', { name: 'Sinh viên', exact: true })).toHaveCount(0)
    const row = tableRow(page, invoice.invoiceCode)
    await expect(row).toContainText(`${room.buildingName} - ${room.roomNumber}`)
    await expect(row).toContainText(`${String(MONTH).padStart(2, '0')}/${YEAR}`)
    await expect(row).toContainText(vnd(invoice.totalAmount))
    await expect(row).toContainText('Chưa thanh toán')
    await expect(page.locator('tbody tr')).toHaveCount(1)
  })

  test('[TC_SINV_03] Xem chi tiết hóa đơn của tôi', async ({ page, api, studentAccount }) => {
    const { invoice } = await seedInvoice(api, studentAccount, 120, 5)
    await page.goto('/my-invoices')
    await rowAction(page, tableRow(page, invoice.invoiceCode), 'Xem chi tiết')

    const detail = dialog(page, `Hóa đơn ${invoice.invoiceCode}`)
    await expect(detail.getByText('Tiền phòng').locator('..')).toContainText(vnd(500000))
    await expect(detail.getByText('Tiền điện').locator('..')).toContainText(vnd(electricityFee(120)))
    await expect(detail.getByText('Tiền nước').locator('..')).toContainText(vnd(5 * WATER_PRICE))
    await expect(detail.getByText('Phí dịch vụ').locator('..')).toContainText(vnd(SERVICE_FEE))
    await expect(detail.getByText('Tổng cộng').locator('..')).toContainText(
      vnd(500000 + electricityFee(120) + 5 * WATER_PRICE + SERVICE_FEE),
    )
  })

  test('VietQR mô phỏng không tự ghi nhận thanh toán', async ({ page, api, studentAccount }) => {
    const { invoice } = await seedInvoice(api, studentAccount)
    await page.goto('/my-invoices')
    await rowAction(page, tableRow(page, invoice.invoiceCode), 'Xem chi tiết')
    await page.getByRole('button', { name: 'Chuyển khoản bằng VietQR' }).click()
    await expect(page.getByText('Mã QR demo · Không chuyển tiền')).toBeVisible()
    await expect(page.getByRole('dialog').locator('svg title')).toHaveText('Mã VietQR cho hóa đơn ' + invoice.invoiceCode)
    expect((await api.listInvoices({ contractId: invoice.contractId })).content[0].status).toBe('UNPAID')
  })

  test('[TC_SINV_04] Sinh viên không tự thanh toán, chờ cán bộ xác nhận', async ({ page, api, studentAccount }) => {
    const { invoice } = await seedInvoice(api, studentAccount)
    await page.goto('/my-invoices')
    await expect(page.getByText(/hóa đơn.*cập nhật sau khi cán bộ/i)).toBeVisible()
    await tableRow(page, invoice.invoiceCode).getByRole('button', { name: 'Thao tác' }).click()
    await expect(rowActionItems(page).filter({ hasText: 'Xem chi tiết' })).toHaveCount(1)
    await expect(rowActionItems(page).filter({ hasText: 'Thanh toán' })).toHaveCount(0)
    await page.keyboard.press('Escape')

    const response = await page.request.post(`${env.apiUrl}/invoices/${invoice.id}/pay`, {
      headers: { Authorization: `Bearer ${studentAccount.token}` },
    })
    expect(response.status()).toBe(403)
    expect((await api.listInvoices({ contractId: invoice.contractId })).content[0].status).toBe('UNPAID')

    await api.payInvoice(invoice.id)
    await page.reload()
    await expect(tableRow(page, invoice.invoiceCode)).toContainText('Đã thanh toán')
  })

  test('[TC_SINV_05] Chỉ thấy hóa đơn của chính mình', async ({ page, api, studentAccount }) => {
    const mine = await seedInvoice(api, studentAccount)
    const { room } = await api.createHousing()
    const otherContract = await api.createActiveContract((await api.createStudent()).id, room.id)
    const other = await api.generateInvoice(otherContract, {
      month: MONTH,
      year: YEAR,
      electricityOld: 0,
      electricityNew: 10,
      waterOld: 0,
      waterNew: 1,
    })
    await page.goto('/my-invoices')

    await expect(tableRow(page, mine.invoice.invoiceCode)).toBeVisible()
    await expect(tableRow(page, other.invoiceCode)).toHaveCount(0)
  })

  test('[TC_SINV_06] Yêu cầu đăng nhập lại sau khi hồ sơ và tài khoản bị xóa', async ({ page, api, studentAccount }) => {
    await api.delete(`students/${studentAccount.student.id}`)
    await page.goto('/my-invoices')
    await expect(page).toHaveURL(/\/login(?:\?|$)/)
    await expect(page.getByRole('button', { name: 'Đăng nhập' })).toBeVisible()
  })
})
