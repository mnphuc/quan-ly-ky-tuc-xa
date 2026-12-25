import { adminTest as test, expect } from '../../fixtures'
import type { KtxApi } from '../../utils/api'
import { SERVICE_FEE, WATER_PRICE, electricityFee, isoDate, viDate, vnd } from '../../utils/data'
import type { Contract, Room, Student } from '../../utils/types'
import { chooseOption, confirm, dialog, expectToast, fieldError, rowAction, rowActionItems, tableRow, waitForTable } from '../../utils/ui'

type Page = import('@playwright/test').Page

const now = new Date()
const MONTH = now.getMonth() + 1
const YEAR = now.getFullYear()

function dueDate(month: number, year: number) {
  return isoDate(15, new Date(year, month, 0))
}

async function seedActive(api: KtxApi, price = 500000) {
  const { room } = await api.createHousing({}, { pricePerMonth: price })
  const student = await api.createStudent()
  const contract = await api.createActiveContract(student.id, room.id)
  return { room, student, contract }
}

function contractLabel(contract: Contract, student: Student, room: Room) {
  return `${contract.contractCode} - ${student.fullName} - ${room.buildingName} - ${room.roomNumber}`
}

function form(page: Page) {
  return dialog(page, 'Tạo hóa đơn')
}

async function openCreate(page: Page) {
  await page.goto('/invoices')
  await waitForTable(page)
  await page.getByRole('button', { name: 'Tạo hóa đơn' }).click()
  await expect(form(page)).toBeVisible()
}

async function fillReadings(page: Page, values: { eOld: number; eNew: number; wOld: number; wNew: number }) {
  const modal = form(page)
  await modal.locator('#electricityOld').fill(String(values.eOld))
  await modal.locator('#electricityNew').fill(String(values.eNew))
  await modal.locator('#waterOld').fill(String(values.wOld))
  await modal.locator('#waterNew').fill(String(values.wNew))
}

async function submit(page: Page) {
  await form(page).getByRole('button', { name: 'Tạo hóa đơn' }).click()
}

function reading(eOld: number, eNew: number, wOld: number, wNew: number) {
  return { month: MONTH, year: YEAR, electricityOld: eOld, electricityNew: eNew, waterOld: wOld, waterNew: wNew }
}

test.describe('Admin - Quản lý hóa đơn', () => {
  test('[TC_INV_01] Hiển thị danh sách hóa đơn', async ({ page, api }) => {
    const { room, student, contract } = await seedActive(api)
    const invoice = await api.generateInvoice(contract, reading(0, 10, 0, 1))
    await page.goto('/invoices')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hóa đơn')
    for (const header of ['Mã hóa đơn', 'Sinh viên', 'Phòng', 'Kỳ', 'Tổng tiền', 'Hạn thanh toán', 'Trạng thái']) {
      await expect(page.getByRole('columnheader', { name: header, exact: true })).toBeVisible()
    }
    const row = tableRow(page, invoice.invoiceCode)
    await expect(row).toContainText(student.fullName)
    await expect(row).toContainText(`${room.buildingName} - ${room.roomNumber}`)
    await expect(row).toContainText(`${String(MONTH).padStart(2, '0')}/${YEAR}`)
    await expect(row).toContainText(vnd(invoice.totalAmount))
    await expect(row).toContainText(viDate(dueDate(MONTH, YEAR)))
    await expect(row).toContainText('Chưa thanh toán')
  })

  test('[TC_INV_02] Tạo hóa đơn và tính tiền điện bậc thang, nước, dịch vụ', async ({ page, api }) => {
    const { room, student, contract } = await seedActive(api, 500000)
    await openCreate(page)
    await chooseOption(page, form(page).locator('#contractId'), contractLabel(contract, student, room))
    await fillReadings(page, { eOld: 100, eNew: 250, wOld: 10, wNew: 18 })
    await submit(page)

    await expectToast(page, 'Tạo hóa đơn thành công')
    await expect(form(page)).toBeHidden()
    const invoice = (await api.listInvoices({ contractId: contract.id })).content[0]
    const electricity = electricityFee(150)
    const water = 8 * WATER_PRICE
    expect(electricity).toBe(441625)
    expect(invoice).toMatchObject({
      month: MONTH,
      year: YEAR,
      roomFee: 500000,
      electricityFee: electricity,
      waterFee: water,
      serviceFee: SERVICE_FEE,
      totalAmount: 500000 + electricity + water + SERVICE_FEE,
      status: 'UNPAID',
      dueDate: dueDate(MONTH, YEAR),
    })
    await expect(tableRow(page, invoice.invoiceCode)).toContainText(vnd(1111625))
  })

  test('[TC_INV_03] Giá trị mặc định và bỏ trống hợp đồng', async ({ page }) => {
    await openCreate(page)
    const modal = form(page)
    await expect(modal.locator('#month')).toHaveValue(String(MONTH))
    await expect(modal.locator('#year')).toHaveValue(String(YEAR))
    for (const id of ['#electricityOld', '#electricityNew', '#waterOld', '#waterNew']) {
      await expect(modal.locator(id)).toHaveValue('0')
    }
    await submit(page)
    await expect(fieldError(modal, 'Vui lòng chọn hợp đồng')).toBeVisible()
  })

  test('[TC_INV_04] Chỉ số mới nhỏ hơn chỉ số cũ', async ({ page, api }) => {
    const { room, student, contract } = await seedActive(api)
    await openCreate(page)
    await chooseOption(page, form(page).locator('#contractId'), contractLabel(contract, student, room))
    await fillReadings(page, { eOld: 200, eNew: 150, wOld: 30, wNew: 20 })
    await submit(page)

    const errors = fieldError(form(page), 'Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ')
    await expect(errors).toHaveCount(2)
    expect((await api.listInvoices({ contractId: contract.id })).totalElements).toBe(0)
  })

  test('[TC_INV_05] Không cho tạo trùng hóa đơn cùng hợp đồng và kỳ', async ({ page, api }) => {
    const { room, student, contract } = await seedActive(api)
    await api.generateInvoice(contract, reading(0, 20, 0, 2))
    await openCreate(page)
    await chooseOption(page, form(page).locator('#contractId'), contractLabel(contract, student, room))
    await fillReadings(page, { eOld: 0, eNew: 20, wOld: 0, wNew: 2 })
    await submit(page)

    await expectToast(page, 'Invoice already exists for this contract and period')
    expect((await api.listInvoices({ contractId: contract.id })).totalElements).toBe(1)
  })

  test('[TC_INV_06] Chỉ hợp đồng đang hiệu lực được chọn để tạo hóa đơn', async ({ page, api }) => {
    const active = await seedActive(api)
    const { room } = await api.createHousing()
    const pending = await api.createContract({ studentId: (await api.createStudent()).id, roomId: room.id })
    await openCreate(page)
    await form(page).locator('#contractId').click()

    const options = page.getByRole('option')
    await expect(options.filter({ hasText: active.contract.contractCode })).toHaveCount(1)
    await expect(options.filter({ hasText: pending.contractCode })).toHaveCount(0)
  })

  test('[TC_INV_07] Xem chi tiết hóa đơn', async ({ page, api }) => {
    const { contract } = await seedActive(api, 600000)
    const invoice = await api.generateInvoice(contract, reading(0, 60, 0, 3))
    await page.goto('/invoices')
    await rowAction(page, tableRow(page, invoice.invoiceCode), 'Xem chi tiết')

    const detail = dialog(page, `Hóa đơn ${invoice.invoiceCode}`)
    await expect(detail).toContainText(`Kỳ thanh toán tháng ${MONTH}/${YEAR}`)
    await expect(detail).toContainText('Chưa thanh toán')
    await expect(detail.getByText('Tiền phòng').locator('..')).toContainText(vnd(600000))
    await expect(detail.getByText('Tiền điện').locator('..')).toContainText(vnd(electricityFee(60)))
    await expect(detail.getByText('Tiền nước').locator('..')).toContainText(vnd(3 * WATER_PRICE))
    await expect(detail.getByText('Phí dịch vụ').locator('..')).toContainText(vnd(SERVICE_FEE))
    await expect(detail.getByText('Tổng cộng').locator('..')).toContainText(vnd(invoice.totalAmount))
    await expect(detail.getByText('Hạn thanh toán').locator('..')).toContainText(viDate(dueDate(MONTH, YEAR)))
    await expect(detail.getByText('Ngày thanh toán').locator('..')).toContainText('-')
  })

  test('[TC_INV_08] Thanh toán hóa đơn', async ({ page, api }) => {
    const { contract } = await seedActive(api)
    const invoice = await api.generateInvoice(contract, reading(0, 30, 0, 2))
    await page.goto('/invoices')
    await rowAction(page, tableRow(page, invoice.invoiceCode), 'Thanh toán')
    await expect(
      page.getByText(`Xác nhận thanh toán hóa đơn ${invoice.invoiceCode} với số tiền ${vnd(invoice.totalAmount)}?`),
    ).toBeVisible()
    await confirm(page, 'Thanh toán hóa đơn', 'Thanh toán')

    await expectToast(page, 'Thanh toán hóa đơn thành công')
    await expect(tableRow(page, invoice.invoiceCode)).toContainText('Đã thanh toán')
    await tableRow(page, invoice.invoiceCode).getByRole('button', { name: 'Thao tác' }).click()
    await expect(rowActionItems(page).filter({ hasText: 'Thanh toán' })).toHaveCount(0)
    await page.keyboard.press('Escape')

    await rowAction(page, tableRow(page, invoice.invoiceCode), 'Xem chi tiết')
    const detail = dialog(page, `Hóa đơn ${invoice.invoiceCode}`)
    await expect(detail.getByText('Ngày thanh toán').locator('..')).toContainText(viDate(isoDate(0)))
  })

  test('[TC_INV_09] Lọc hóa đơn theo trạng thái', async ({ page, api }) => {
    const first = await seedActive(api)
    const second = await seedActive(api)
    const unpaid = await api.generateInvoice(first.contract, reading(0, 10, 0, 1))
    const paid = await api.generateInvoice(second.contract, reading(0, 10, 0, 1))
    await api.payInvoice(paid.id)
    await page.goto('/invoices')
    const filter = page.locator('main').getByRole('combobox')
    await expect(filter).toHaveText('Tất cả trạng thái')

    await chooseOption(page, filter, 'Đã thanh toán')
    await waitForTable(page)
    await expect(tableRow(page, paid.invoiceCode)).toBeVisible()
    await expect(tableRow(page, unpaid.invoiceCode)).toHaveCount(0)

    await chooseOption(page, filter, 'Chưa thanh toán')
    await waitForTable(page)
    await expect(tableRow(page, unpaid.invoiceCode)).toBeVisible()
    await expect(tableRow(page, paid.invoiceCode)).toHaveCount(0)
  })

  test('Hóa đơn lập sau ngày đến hạn hiện ngay trong nhóm quá hạn', async ({ page, api }) => {
    const period = new Date(YEAR, MONTH - 3, 1)
    const { room } = await api.createHousing()
    const student = await api.createStudent()
    const contract = await api.createContract({
      roomId: room.id,
      studentId: student.id,
      startDate: isoDate(0, period),
      endDate: isoDate(90),
    })
    await api.approveContract(contract.id)
    const invoice = await api.generateInvoice(contract, {
      ...reading(0, 10, 0, 1),
      month: period.getMonth() + 1,
      year: period.getFullYear(),
    })
    expect(invoice.status).toBe('OVERDUE')

    await page.goto('/')
    await page.getByRole('link', { name: /Hóa đơn quá hạn/ }).click()
    await expect(page).toHaveURL(/status=OVERDUE/)
    await expect(tableRow(page, invoice.invoiceCode)).toContainText('Quá hạn')

    expect((await api.listInvoices({ contractId: contract.id, status: 'UNPAID' })).totalElements).toBe(0)
    await api.payInvoice(invoice.id)
    expect((await api.listInvoices({ contractId: contract.id, status: 'OVERDUE' })).totalElements).toBe(0)
  })

  test('[TC_INV_10] Năm ngoài khoảng 2000 - 2100', async ({ page, api }) => {
    const { room, student, contract } = await seedActive(api)
    await openCreate(page)
    await chooseOption(page, form(page).locator('#contractId'), contractLabel(contract, student, room))
    await form(page).locator('#year').fill('1999')
    await submit(page)

    await expect(fieldError(form(page), 'Năm không hợp lệ')).toBeVisible()
  })

  test('[TC_INV_11] Tháng ngoài khoảng 1 - 12 bị chặn', async ({ page, api }) => {
    const { room, student, contract } = await seedActive(api)
    await openCreate(page)
    await chooseOption(page, form(page).locator('#contractId'), contractLabel(contract, student, room))
    await form(page).locator('#month').fill('13')
    await submit(page)

    const month = form(page).locator('#month')
    expect(await month.evaluate((el: HTMLInputElement) => el.validity.rangeOverflow)).toBe(true)
    await expect(form(page)).toBeVisible()
    expect((await api.listInvoices({ contractId: contract.id })).totalElements).toBe(0)
  })
})
