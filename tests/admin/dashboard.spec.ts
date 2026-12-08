import { adminTest as test, expect } from '../../fixtures'
import { AppShell } from '../../pages/AppShell'
import type { PageResponse } from '../../utils/types'

function statCard(page: import('@playwright/test').Page, title: string) {
  return page.locator('[data-slot="card"]').filter({
    has: page.locator('[data-slot="card-description"]', { hasText: new RegExp(`^${title}$`) }),
  })
}

test.describe('Admin - Tổng quan & điều hướng', () => {
  test('[TC_DASH_01] Trang Tổng quan hiển thị lời chào và 6 thẻ thống kê', async ({ page, adminAuth }) => {
    await page.goto('/')
    const shell = new AppShell(page)
    await expect(shell.heading).toHaveText('Tổng quan')
    await expect(page.getByText(`Xin chào ${adminAuth.user.fullName}`)).toBeVisible()
    for (const title of [
      'Sinh viên',
      'Tòa nhà',
      'Phòng',
      'Hợp đồng đang hiệu lực',
      'Hóa đơn chưa thanh toán',
      'Doanh thu đã thu',
    ]) {
      await expect(statCard(page, title)).toBeVisible()
    }
  })

  test('[TC_DASH_02] Số liệu thống kê khớp với dữ liệu hệ thống', async ({ page, api }) => {
    await api.createStudent()
    await api.createHousing()
    const [students, buildings, rooms, active, pending] = await Promise.all([
      api.get<PageResponse<unknown>>('students', { size: 1 }),
      api.get<PageResponse<unknown>>('buildings', { size: 1 }),
      api.get<PageResponse<unknown>>('rooms', { size: 1 }),
      api.get<PageResponse<unknown>>('contracts', { size: 1, status: 'ACTIVE' }),
      api.get<PageResponse<unknown>>('contracts', { size: 1, status: 'PENDING' }),
    ])

    await page.goto('/')
    const title = (name: string) => statCard(page, name).locator('[data-slot="card-title"]')
    await expect(title('Sinh viên')).toHaveText(String(students.totalElements))
    await expect(title('Tòa nhà')).toHaveText(String(buildings.totalElements))
    await expect(title('Phòng')).toHaveText(String(rooms.totalElements))
    await expect(title('Hợp đồng đang hiệu lực')).toHaveText(String(active.totalElements))
    await expect(statCard(page, 'Hợp đồng đang hiệu lực')).toContainText(
      `${pending.totalElements} hợp đồng chờ duyệt`,
    )
  })

  test('[TC_NAV_01] Điều hướng bằng thanh bên tới từng chức năng', async ({ page }) => {
    await page.goto('/')
    const shell = new AppShell(page)
    const pages: Array<[string, string, string]> = [
      ['Sinh viên', '/students', 'Sinh viên'],
      ['Tòa nhà', '/buildings', 'Tòa nhà'],
      ['Phòng', '/rooms', 'Phòng'],
      ['Hợp đồng', '/contracts', 'Hợp đồng'],
      ['Hóa đơn', '/invoices', 'Hóa đơn'],
      ['Tổng quan', '/', 'Tổng quan'],
    ]
    for (const [menu, path, heading] of pages) {
      await shell.navigate(menu)
      await expect(page).toHaveURL(new RegExp(`${path === '/' ? '/' : path}$`))
      await expect(shell.heading).toHaveText(heading)
      await expect(page.locator('header')).toContainText(menu)
      await expect(shell.navLink(menu)).toHaveAttribute('data-active', 'true')
    }
  })

  test('[TC_NAV_02] Đường dẫn không tồn tại chuyển về Tổng quan', async ({ page }) => {
    await page.goto('/khong-ton-tai')
    await expect(page).toHaveURL(/\/$/)
    await expect(new AppShell(page).heading).toHaveText('Tổng quan')
  })
})
