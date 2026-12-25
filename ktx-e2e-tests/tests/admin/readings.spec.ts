import { adminTest as test, expect } from '../../fixtures'
import { chooseOption, dialog, rowAction, tableRow, waitForTable } from '../../utils/ui'

test('Ghi và sửa chỉ số theo phòng, dùng lại khi lập hóa đơn và khóa kỳ đã thu phí', async ({
  page,
  api,
}) => {
  const { room, building } = await api.createHousing()
  const student = await api.createStudent()
  const contract = await api.createActiveContract(student.id, room.id)
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const period = year + '-' + String(month).padStart(2, '0')
  const openReadings = async () => {
    await page.goto('/rooms')
    await chooseOption(
      page,
      page.getByRole('combobox').first(),
      building.code + ' - ' + building.name,
    )
    await waitForTable(page)
    await rowAction(page, tableRow(page, room.roomNumber), 'Chỉ số điện nước')
  }
  const form = dialog(page, 'Chỉ số điện nước')
  const save = form.getByRole('button', { name: 'Lưu chỉ số' })
  await openReadings()
  await form.locator('#electricityNew').fill('43.5')
  await form.locator('#waterNew').fill('4')
  await save.click()
  await expect(form).toBeHidden()
  expect((await api.listInvoices({ contractId: contract.id })).totalElements).toBe(0)

  await openReadings()
  await expect(form.locator('#electricityNew')).toHaveValue('43.5')
  await form.locator('#waterNew').fill('5')
  await save.click()
  await expect(form).toBeHidden()
  await page.goto('/invoices')
  await page.getByRole('button', { name: 'Tạo hóa đơn' }).click()
  const invoice = dialog(page, 'Tạo hóa đơn')
  await chooseOption(page, invoice.locator('#contractId'), new RegExp(contract.contractCode))
  await expect(invoice.locator('#waterNew')).toHaveValue('5')
  await expect(invoice.locator('#electricityNew')).toHaveValue('43.5')
  await invoice.getByRole('button', { name: 'Tạo hóa đơn' }).click()
  await expect(invoice).toBeHidden()
  const bill = (await api.listInvoices({ contractId: contract.id })).content[0]
  const filter = page.getByLabel('Kỳ hóa đơn')
  await filter.fill(year - 1 + '-01')
  await expect(tableRow(page, bill.invoiceCode)).toHaveCount(0)
  await filter.fill(period)
  await expect(tableRow(page, bill.invoiceCode)).toBeVisible()

  await openReadings()
  await expect(form.getByText(/Chỉ số điện nước đã khóa/)).toBeVisible()
  await expect(save).toBeDisabled()
  await form.locator('#year').fill(String(month === 12 ? year + 1 : year))
  await form.locator('#month').fill(String((month % 12) + 1))
  await expect(form.locator('#electricityOld')).toHaveValue('43.5')
  await expect(form.locator('#waterOld')).toHaveValue('5')
  await expect(save).toBeEnabled()
  await form.getByRole('button', { name: month + '/' + year }).click()
  await expect(save).toBeDisabled()
})
