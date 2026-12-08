import { expect, studentTest as test } from '../../fixtures'
import { viDate, vnd } from '../../utils/data'
import { pdfFile } from '../../utils/files'

type Page = import('@playwright/test').Page

function contractCard(page: Page, code: string) {
  return page.locator('[data-slot="card"]').filter({ hasText: code })
}

test.describe('Sinh viên - Hợp đồng của tôi', () => {
  test('[TC_SCON_01] Sinh viên chưa có hợp đồng', async ({ page }) => {
    await page.goto('/my-contract')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hợp đồng của tôi')
    await expect(page.getByText('Bạn chưa có hợp đồng nội trú nào.')).toBeVisible()
  })

  test('[TC_SCON_02] Xem thông tin hợp đồng của tôi', async ({ page, api, studentAccount }) => {
    const { room } = await api.createHousing({}, { pricePerMonth: 900000 })
    const contract = await api.createContract({
      studentId: studentAccount.student.id,
      roomId: room.id,
      deposit: 1800000,
    })
    await page.goto('/my-contract')

    const card = contractCard(page, contract.contractCode)
    await expect(card).toContainText(`${room.buildingName} - Phòng ${room.roomNumber}`)
    await expect(card).toContainText('Chờ duyệt')
    await expect(card).toContainText(`${viDate(contract.startDate)} - ${viDate(contract.endDate)}`)
    await expect(card).toContainText(`Phí hàng tháng: ${vnd(900000)}`)
    await expect(card).toContainText(`Đặt cọc: ${vnd(1800000)}`)
    await expect(card.getByRole('button', { name: 'Tải bản hợp đồng đã ký' })).toHaveCount(0)

    await api.approveContract(contract.id)
    await page.reload()
    await expect(contractCard(page, contract.contractCode)).toContainText('Đang hiệu lực')
  })

  test('[TC_SCON_03] Tải bản hợp đồng đã ký', async ({ page, api, studentAccount }) => {
    const { room } = await api.createHousing()
    const contract = await api.createActiveContract(studentAccount.student.id, room.id)
    const file = pdfFile(`ban-ky-${contract.contractCode}.pdf`)
    await api.uploadSignedDocument(contract.id, file)
    await page.goto('/my-contract')

    const downloadPromise = page.waitForEvent('download')
    await contractCard(page, contract.contractCode).getByRole('button', { name: 'Tải bản hợp đồng đã ký' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe(file.name)
  })

  test('[TC_SCON_04] Chỉ thấy hợp đồng của chính mình', async ({ page, api, studentAccount }) => {
    const { building, room } = await api.createHousing()
    const mine = await api.createContract({ studentId: studentAccount.student.id, roomId: room.id })
    const otherRoom = await api.createRoom(building.id)
    const other = await api.createContract({ studentId: (await api.createStudent()).id, roomId: otherRoom.id })
    await page.goto('/my-contract')

    await expect(contractCard(page, mine.contractCode)).toBeVisible()
    await expect(page.getByText(other.contractCode)).toHaveCount(0)
  })

  test('[TC_SCON_05] Hiển thị cả hợp đồng cũ đã chấm dứt', async ({ page, api, studentAccount }) => {
    const { building, room } = await api.createHousing()
    const old = await api.createContract({ studentId: studentAccount.student.id, roomId: room.id })
    await api.terminateContract(old.id)
    const newRoom = await api.createRoom(building.id)
    const current = await api.createActiveContract(studentAccount.student.id, newRoom.id)
    await page.goto('/my-contract')

    await expect(contractCard(page, old.contractCode)).toContainText('Đã chấm dứt')
    await expect(contractCard(page, current.contractCode)).toContainText('Đang hiệu lực')
  })
})
