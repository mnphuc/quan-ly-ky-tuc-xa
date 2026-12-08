import { adminTest as test, expect } from '../../fixtures'
import { ContractsPage } from '../../pages/admin/ContractsPage'
import type { KtxApi } from '../../utils/api'
import { largeFile, pdfFile, textFile } from '../../utils/files'
import { dialog, expectToast, rowAction } from '../../utils/ui'

type Page = import('@playwright/test').Page

async function seedContract(api: KtxApi) {
  const { room } = await api.createHousing()
  const student = await api.createStudent()
  return api.createContract({ studentId: student.id, roomId: room.id })
}

function signedDialog(page: Page) {
  return dialog(page, 'Bản hợp đồng đã ký')
}

async function openSigned(page: Page, code: string, action = 'Tải lên bản đã ký') {
  const contracts = new ContractsPage(page)
  await contracts.goto()
  await rowAction(page, contracts.row(code), action)
  await expect(signedDialog(page)).toBeVisible()
  return contracts
}

test.describe('Admin - Bản hợp đồng đã ký', () => {
  test('[TC_SIGN_01] Mở hộp thoại tải lên khi hợp đồng chưa có bản đã ký', async ({ page, api }) => {
    const contract = await seedContract(api)
    await openSigned(page, contract.contractCode)
    const modal = signedDialog(page)

    await expect(modal).toContainText(`Hợp đồng ${contract.contractCode}`)
    await expect(modal.getByText('Bấm để chọn file hợp đồng đã ký (.doc, .docx, .pdf – tối đa 10MB)')).toBeVisible()
    await expect(modal.getByRole('button', { name: 'Tải lên', exact: true })).toBeDisabled()
  })

  test('[TC_SIGN_02] Chọn file sai định dạng', async ({ page, api }) => {
    const contract = await seedContract(api)
    await openSigned(page, contract.contractCode)
    const modal = signedDialog(page)
    await modal.locator('#signed-contract-file').setInputFiles(textFile())

    await expect(modal.getByText('Chỉ hỗ trợ file Word (.doc, .docx) hoặc PDF')).toBeVisible()
    await expect(modal.getByRole('button', { name: 'Tải lên', exact: true })).toBeDisabled()
  })

  test('[TC_SIGN_03] Chọn file vượt quá 10MB', async ({ page, api }) => {
    const contract = await seedContract(api)
    await openSigned(page, contract.contractCode)
    const modal = signedDialog(page)
    await modal
      .locator('#signed-contract-file')
      .setInputFiles(largeFile('qua-lon.pdf', 10 * 1024 * 1024 + 1, 'application/pdf'))

    await expect(modal.getByText('File không được vượt quá 10MB')).toBeVisible()
    await expect(modal.getByRole('button', { name: 'Tải lên', exact: true })).toBeDisabled()
  })

  test('[TC_SIGN_04] Tải lên bản hợp đồng đã ký (PDF)', async ({ page, api }) => {
    const contract = await seedContract(api)
    const contracts = await openSigned(page, contract.contractCode)
    const modal = signedDialog(page)
    const file = pdfFile(`hd-${contract.contractCode}.pdf`)
    await modal.locator('#signed-contract-file').setInputFiles(file)
    await expect(modal.getByText(file.name)).toBeVisible()
    await modal.getByRole('button', { name: 'Tải lên', exact: true }).click()

    await expectToast(page, 'Đã tải lên bản hợp đồng đã ký')
    await expect(modal).toBeHidden()
    await expect(contracts.row(contract.contractCode)).toContainText(file.name)
  })

  test('[TC_SIGN_05] Tải về bản hợp đồng đã ký từ danh sách', async ({ page, api }) => {
    const contract = await seedContract(api)
    const file = pdfFile(`ban-ky-${contract.contractCode}.pdf`)
    await api.uploadSignedDocument(contract.id, file)
    const contracts = new ContractsPage(page)
    await contracts.goto()

    const downloadPromise = page.waitForEvent('download')
    await contracts.row(contract.contractCode).getByRole('button', { name: file.name }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe(file.name)
  })

  test('[TC_SIGN_06] Thay thế bản hợp đồng đã ký', async ({ page, api }) => {
    const contract = await seedContract(api)
    await api.uploadSignedDocument(contract.id, pdfFile('ban-cu.pdf'))
    const contracts = await openSigned(page, contract.contractCode, 'Quản lý bản đã ký')
    const modal = signedDialog(page)
    await expect(modal).toContainText('ban-cu.pdf')
    await expect(modal.getByRole('button', { name: 'Tải về' })).toBeVisible()

    const replacement = pdfFile('ban-moi.pdf')
    await modal.locator('#signed-contract-file').setInputFiles(replacement)
    await modal.getByRole('button', { name: 'Thay thế bản đã ký' }).click()

    await expectToast(page, 'Đã tải lên bản hợp đồng đã ký')
    await expect(contracts.row(contract.contractCode)).toContainText('ban-moi.pdf')
  })

  test('[TC_SIGN_07] Xóa bản hợp đồng đã ký (xác nhận 2 bước)', async ({ page, api }) => {
    const contract = await seedContract(api)
    await api.uploadSignedDocument(contract.id, pdfFile('can-xoa.pdf'))
    const contracts = await openSigned(page, contract.contractCode, 'Quản lý bản đã ký')
    const modal = signedDialog(page)

    await modal.getByRole('button', { name: 'Xóa', exact: true }).click()
    await expect(modal.getByRole('button', { name: 'Xác nhận xóa' })).toBeVisible()
    await modal.getByRole('button', { name: 'Xác nhận xóa' }).click()

    await expectToast(page, 'Đã xóa bản hợp đồng đã ký')
    await expect(contracts.row(contract.contractCode)).toContainText('Chưa có')
  })
})
