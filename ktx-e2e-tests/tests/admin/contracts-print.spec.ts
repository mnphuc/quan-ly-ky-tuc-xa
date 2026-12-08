import { adminTest as test, expect } from '../../fixtures'
import { ContractsPage } from '../../pages/admin/ContractsPage'
import type { KtxApi } from '../../utils/api'
import { rowAction } from '../../utils/ui'

async function seed(api: KtxApi) {
  const { room } = await api.createHousing()
  const student = await api.createStudent()
  const contract = await api.createActiveContract(student.id, room.id)
  return { room, student, contract }
}

test.describe('Admin - Soạn & in hợp đồng', () => {
  test('[TC_PRN_01] Mở trang soạn hợp đồng với đầy đủ thông tin', async ({ page, api }) => {
    const { room, student, contract } = await seed(api)
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await rowAction(page, contracts.row(contract.contractCode), 'Soạn & in hợp đồng')

    await expect(page).toHaveURL(new RegExp(`/contracts/${contract.id}/print$`))
    const sheet = page.locator('.contract-sheet')
    await expect(sheet).toBeVisible()
    await expect(sheet).toContainText('HỢP ĐỒNG THUÊ CHỖ Ở KÝ TÚC XÁ')
    await expect(sheet).toContainText(`(Mã hợp đồng: ${contract.contractCode})`)
    await expect(sheet).toContainText(student.fullName)
    await expect(sheet).toContainText(student.studentCode)
    await expect(sheet).toContainText(room.roomNumber)
    await expect(sheet).toHaveAttribute('contenteditable', 'true')
    await expect(page.getByRole('button', { name: 'In hợp đồng' })).toBeEnabled()
  })

  test('[TC_PRN_02] Tải hợp đồng dưới dạng file Word (.docx)', async ({ page, api }) => {
    const { contract } = await seed(api)
    await page.goto(`/contracts/${contract.id}/print`)
    await expect(page.locator('.contract-sheet')).toBeVisible()

    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Tải file Word (.docx)' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe(`hop-dong-${contract.contractCode}.docx`)
  })

  test('[TC_PRN_03] Chỉnh sửa nội dung và khôi phục mẫu', async ({ page, api }) => {
    const { contract } = await seed(api)
    await page.goto(`/contracts/${contract.id}/print`)
    const sheet = page.locator('.contract-sheet')
    await expect(sheet).toBeVisible()

    await sheet.locator('p.title').evaluate((el) => {
      el.textContent = 'TIÊU ĐỀ ĐÃ CHỈNH SỬA'
    })
    await expect(sheet).toContainText('TIÊU ĐỀ ĐÃ CHỈNH SỬA')
    await page.getByRole('button', { name: 'Khôi phục mẫu' }).click()
    await expect(sheet).toContainText('HỢP ĐỒNG THUÊ CHỖ Ở KÝ TÚC XÁ')
    await expect(sheet).not.toContainText('TIÊU ĐỀ ĐÃ CHỈNH SỬA')
  })

  test('[TC_PRN_04] Quay lại danh sách hợp đồng', async ({ page, api }) => {
    const { contract } = await seed(api)
    await page.goto(`/contracts/${contract.id}/print`)
    await page.getByRole('button', { name: 'Quay lại' }).click()
    await expect(page).toHaveURL(/\/contracts$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hợp đồng')
  })

  test('[TC_PRN_05] Hợp đồng không tồn tại', async ({ page }) => {
    await page.goto('/contracts/999999999/print')
    await expect(page.getByText('Không tìm thấy hợp đồng.')).toBeVisible()
  })
})
