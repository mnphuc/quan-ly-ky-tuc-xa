import { expect, studentTest as test } from '../../fixtures'
import { AppShell } from '../../pages/AppShell'
import { vnd } from '../../utils/data'

type Page = import('@playwright/test').Page

function statCard(page: Page, title: string) {
  return page.locator('[data-slot="card"]').filter({
    has: page.locator('[data-slot="card-description"]', { hasText: title }),
  })
}

const now = new Date()
const period = { month: now.getMonth() + 1, year: now.getFullYear() }

test.describe('Sinh viên - Tổng quan', () => {
  test('[TC_SDASH_01] Sinh viên chưa có hợp đồng và hóa đơn', async ({ page, studentAccount }) => {
    await page.goto('/')
    await expect(new AppShell(page).heading).toHaveText('Tổng quan')
    await expect(page.getByText(`Xin chào ${studentAccount.user.fullName}`)).toBeVisible()

    const contract = statCard(page, 'Hợp đồng hiện tại')
    await expect(contract.locator('[data-slot="card-title"]')).toHaveText('Chưa có')
    await expect(contract).toContainText('Bạn chưa có hợp đồng đang hiệu lực')
    const invoices = statCard(page, 'Hóa đơn cần thanh toán')
    await expect(invoices.locator('[data-slot="card-title"]')).toHaveText('0')
    await expect(invoices).toContainText(`${vnd(0)} chưa thanh toán`)
  })

  test('[TC_SDASH_02] Sinh viên có hợp đồng hiệu lực và hóa đơn chưa thanh toán', async ({ page, api, studentAccount }) => {
    const { room } = await api.createHousing({}, { pricePerMonth: 700000 })
    const contract = await api.createActiveContract(studentAccount.student.id, room.id)
    const invoice = await api.generateInvoice(contract, {
      ...period,
      electricityOld: 0,
      electricityNew: 40,
      waterOld: 0,
      waterNew: 2,
    })
    await page.goto('/')

    const contractCard = statCard(page, 'Hợp đồng hiện tại')
    await expect(contractCard.locator('[data-slot="card-title"]')).toHaveText(contract.contractCode)
    await expect(contractCard).toContainText(`Phí hàng tháng ${vnd(700000)}`)
    const invoiceCard = statCard(page, 'Hóa đơn cần thanh toán')
    await expect(invoiceCard.locator('[data-slot="card-title"]')).toHaveText('1')
    await expect(invoiceCard).toContainText(`${vnd(invoice.totalAmount)} chưa thanh toán`)
  })

  test('[TC_SDASH_03] Tài khoản chưa liên kết hồ sơ sinh viên', async ({ page, api, studentAccount }) => {
    await api.delete(`students/${studentAccount.student.id}`)
    await page.goto('/')
    await expect(
      page.getByText('Tài khoản của bạn chưa được liên kết với hồ sơ sinh viên. Vui lòng liên hệ ban quản lý ký túc xá để được cập nhật.'),
    ).toBeVisible()
  })

  test('[TC_SDASH_04] Điều hướng các trang của cổng sinh viên', async ({ page }) => {
    await page.goto('/')
    const shell = new AppShell(page)
    for (const [menu, path] of [
      ['Hợp đồng của tôi', '/my-contract'],
      ['Hóa đơn của tôi', '/my-invoices'],
      ['Tổng quan', '/'],
    ] as const) {
      await shell.navigate(menu)
      await expect(page).toHaveURL(new RegExp(`${path}$`))
      await expect(shell.heading).toHaveText(menu)
    }
  })
})
