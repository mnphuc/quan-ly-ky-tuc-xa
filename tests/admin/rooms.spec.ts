import { adminTest as test, expect } from '../../fixtures'
import { ROOM_TYPE_LABELS } from '../../pages/labels'
import { roomData, vnd } from '../../utils/data'
import type { Building, RoomRequest } from '../../utils/types'
import {
  chooseOption,
  confirm,
  dialog,
  expectToast,
  fieldError,
  rowAction,
  tableRow,
  waitForTable,
} from '../../utils/ui'

type Page = import('@playwright/test').Page

function form(page: Page) {
  return dialog(page, /Thêm phòng|Cập nhật phòng/)
}

function buildingFilter(page: Page) {
  return page.locator('main').getByRole('combobox').nth(0)
}

function statusFilter(page: Page) {
  return page.locator('main').getByRole('combobox').nth(1)
}

async function gotoRooms(page: Page, building?: Building) {
  await page.goto('/rooms')
  await waitForTable(page)
  if (building) {
    await chooseOption(page, buildingFilter(page), `${building.code} - ${building.name}`)
    await waitForTable(page)
  }
}

async function fill(page: Page, building: Building | null, data: Partial<RoomRequest>) {
  const modal = form(page)
  if (building) {
    await chooseOption(page, modal.locator('#buildingId'), `${building.code} - ${building.name}`)
  }
  if (data.roomNumber !== undefined) await modal.locator('#roomNumber').fill(data.roomNumber)
  if (data.floor !== undefined) await modal.locator('#floor').fill(String(data.floor))
  if (data.roomType) await chooseOption(page, modal.locator('#roomType'), ROOM_TYPE_LABELS[data.roomType])
  if (data.capacity !== undefined) await modal.locator('#capacity').fill(String(data.capacity))
  if (data.pricePerMonth !== undefined) {
    await modal.locator('#pricePerMonth').fill(String(data.pricePerMonth))
  }
}

async function save(page: Page) {
  await form(page).getByRole('button', { name: 'Lưu' }).click()
}

test.describe('Admin - Quản lý phòng', () => {
  test('[TC_ROOM_01] Hiển thị danh sách phòng và bộ lọc mặc định', async ({ page, api }) => {
    const { building, room } = await api.createHousing({}, { roomType: 'VIP', pricePerMonth: 1200000 })
    await gotoRooms(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Phòng')
    await expect(buildingFilter(page)).toHaveText('Tất cả tòa nhà')
    await expect(statusFilter(page)).toHaveText('Tất cả trạng thái')
    for (const header of ['Phòng', 'Tòa nhà', 'Đối tượng', 'Tầng', 'Loại phòng', 'Sức chứa', 'Giá / tháng', 'Trạng thái']) {
      await expect(page.getByRole('columnheader', { name: header, exact: true })).toBeVisible()
    }

    await chooseOption(page, buildingFilter(page), `${building.code} - ${building.name}`)
    const row = tableRow(page, room.roomNumber)
    await expect(row).toContainText(`${building.code} - ${building.name}`)
    await expect(row).toContainText('VIP')
    await expect(row).toContainText('0/4')
    await expect(row).toContainText(vnd(1200000))
    await expect(row).toContainText('Còn chỗ')
  })

  test('[TC_ROOM_02] Thêm phòng mới hợp lệ', async ({ page, api }) => {
    const building = await api.createBuilding()
    const data = roomData(building.id, { roomType: 'SERVICE', capacity: 6, pricePerMonth: 800000, floor: 3 })
    await gotoRooms(page)
    await page.getByRole('button', { name: 'Thêm phòng' }).click()
    await expect(form(page).getByText('Trạng thái')).toHaveCount(0)
    await fill(page, building, data)
    await save(page)

    await expectToast(page, 'Thêm phòng thành công')
    await expect(form(page)).toBeHidden()
    await chooseOption(page, buildingFilter(page), `${building.code} - ${building.name}`)
    const row = tableRow(page, data.roomNumber)
    await expect(row).toContainText('Dịch vụ')
    await expect(row).toContainText('0/6')
    await expect(row).toContainText(vnd(800000))
    await expect(row).toContainText('Còn chỗ')
  })

  test('[TC_ROOM_03] Bỏ trống tòa nhà, số phòng và loại phòng', async ({ page }) => {
    await gotoRooms(page)
    await page.getByRole('button', { name: 'Thêm phòng' }).click()
    await save(page)

    await expect(fieldError(form(page), 'Vui lòng chọn tòa nhà')).toBeVisible()
    await expect(fieldError(form(page), 'Vui lòng nhập số phòng')).toBeVisible()
    await expect(fieldError(form(page), 'Vui lòng chọn loại phòng')).toBeVisible()
  })

  test('[TC_ROOM_04] Không cho phép trùng số phòng trong cùng tòa nhà', async ({ page, api }) => {
    const { building, room } = await api.createHousing()
    await gotoRooms(page)
    await page.getByRole('button', { name: 'Thêm phòng' }).click()
    await fill(page, building, roomData(building.id, { roomNumber: room.roomNumber }))
    await save(page)

    await expectToast(page, 'Room number already exists in this building')
    await expect(form(page)).toBeVisible()
  })

  test('[TC_ROOM_05] Lọc phòng theo tòa nhà', async ({ page, api }) => {
    const first = await api.createHousing()
    const second = await api.createHousing()
    await gotoRooms(page, first.building)

    await expect(tableRow(page, first.room.roomNumber)).toBeVisible()
    await expect(tableRow(page, second.room.roomNumber)).toHaveCount(0)
    const rows = page.locator('tbody tr')
    for (let i = 0; i < (await rows.count()); i += 1) {
      await expect(rows.nth(i)).toContainText(first.building.code)
    }
  })

  test('[TC_ROOM_06] Lọc phòng theo trạng thái Bảo trì', async ({ page, api }) => {
    const { building, room } = await api.createHousing()
    const maintenance = await api.createRoom(building.id)
    await api.updateRoom(maintenance.id, { ...roomData(building.id), roomNumber: maintenance.roomNumber, status: 'MAINTENANCE' })
    await gotoRooms(page, building)
    await chooseOption(page, statusFilter(page), 'Bảo trì')
    await waitForTable(page)

    await expect(tableRow(page, maintenance.roomNumber)).toContainText('Bảo trì')
    await expect(tableRow(page, room.roomNumber)).toHaveCount(0)
  })

  test('[TC_ROOM_07] Cập nhật phòng và chuyển trạng thái Bảo trì', async ({ page, api }) => {
    const { building, room } = await api.createHousing()
    await gotoRooms(page, building)
    await rowAction(page, tableRow(page, room.roomNumber), 'Chỉnh sửa')
    const modal = form(page)
    await expect(modal).toContainText('Cập nhật phòng')
    await expect(modal.locator('#roomNumber')).toHaveValue(room.roomNumber)
    await expect(modal.locator('#status')).toHaveText('Còn chỗ')

    await fill(page, null, { capacity: 8, pricePerMonth: 650000 })
    await chooseOption(page, modal.locator('#status'), 'Bảo trì')
    await save(page)

    await expectToast(page, 'Cập nhật phòng thành công')
    const row = tableRow(page, room.roomNumber)
    await expect(row).toContainText('0/8')
    await expect(row).toContainText(vnd(650000))
    await expect(row).toContainText('Bảo trì')
  })

  test('[TC_ROOM_08] Không cho phép giảm sức chứa thấp hơn số người đang ở', async ({ page, api }) => {
    const { building, room } = await api.createHousing({}, { capacity: 2 })
    for (let i = 0; i < 2; i += 1) {
      const student = await api.createStudent()
      await api.createContract({ studentId: student.id, roomId: room.id })
    }
    await gotoRooms(page, building)
    await rowAction(page, tableRow(page, room.roomNumber), 'Chỉnh sửa')
    await fill(page, null, { capacity: 1 })
    await save(page)

    await expectToast(page, 'Capacity cannot be lower than current occupancy')
    expect((await api.getRoom(room.id)).capacity).toBe(2)
  })

  test('[TC_ROOM_09] Xóa phòng trống', async ({ page, api }) => {
    const { building, room } = await api.createHousing()
    await gotoRooms(page, building)
    await rowAction(page, tableRow(page, room.roomNumber), 'Xóa')
    await expect(page.getByText(`Bạn có chắc chắn muốn xóa phòng ${room.roomNumber}?`)).toBeVisible()
    await confirm(page, 'Xóa phòng', 'Xóa')

    await expectToast(page, 'Đã xóa phòng')
    await expect(tableRow(page, room.roomNumber)).toHaveCount(0)
  })

  test('[TC_ROOM_10] Không cho phép xóa phòng đang có người ở', async ({ page, api }) => {
    const { building, room } = await api.createHousing()
    const student = await api.createStudent()
    await api.createContract({ studentId: student.id, roomId: room.id })
    await gotoRooms(page, building)
    await rowAction(page, tableRow(page, room.roomNumber), 'Xóa')
    await dialog(page, 'Xóa phòng').getByRole('button', { name: 'Xóa', exact: true }).click()

    await expectToast(page, 'Cannot delete a room that still has occupants')
    expect((await api.getRoom(room.id)).currentOccupancy).toBe(1)
  })

  test('[TC_ROOM_11] Phòng đủ người tự chuyển sang trạng thái Đã đầy', async ({ page, api }) => {
    const { building, room } = await api.createHousing({}, { capacity: 1 })
    const student = await api.createStudent()
    await api.createContract({ studentId: student.id, roomId: room.id })
    await gotoRooms(page, building)

    const row = tableRow(page, room.roomNumber)
    await expect(row).toContainText('1/1')
    await expect(row).toContainText('Đã đầy')
  })

  test('[TC_ROOM_12] Sức chứa nhỏ hơn 1 bị chặn', async ({ page, api }) => {
    const building = await api.createBuilding()
    const data = roomData(building.id, { capacity: 0 })
    await gotoRooms(page)
    await page.getByRole('button', { name: 'Thêm phòng' }).click()
    await fill(page, building, data)
    await save(page)

    const capacity = form(page).locator('#capacity')
    expect(await capacity.evaluate((el: HTMLInputElement) => el.validity.rangeUnderflow)).toBe(true)
    await expect(form(page)).toBeVisible()
    expect((await api.listRooms({ buildingId: building.id })).totalElements).toBe(0)
  })
})
