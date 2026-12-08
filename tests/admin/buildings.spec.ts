import { adminTest as test, expect } from '../../fixtures'
import { GENDER_RESTRICTION_LABELS } from '../../pages/labels'
import { buildingData } from '../../utils/data'
import type { BuildingRequest } from '../../utils/types'
import {
  chooseOption,
  confirm,
  dialog,
  expectToast,
  fieldError,
  findRowAcrossPages,
  rowAction,
  tableRow,
  waitForTable,
} from '../../utils/ui'

type Page = import('@playwright/test').Page

function form(page: Page) {
  return dialog(page, /Thêm tòa nhà|Cập nhật tòa nhà/)
}

async function openCreate(page: Page) {
  await page.goto('/buildings')
  await waitForTable(page)
  await page.getByRole('button', { name: 'Thêm tòa nhà' }).click()
  await expect(form(page)).toBeVisible()
}

async function fill(page: Page, data: Partial<BuildingRequest>) {
  const modal = form(page)
  if (data.code !== undefined) await modal.locator('#code').fill(data.code)
  if (data.name !== undefined) await modal.locator('#name').fill(data.name)
  if (data.genderRestriction) {
    await chooseOption(page, modal.locator('#genderRestriction'), GENDER_RESTRICTION_LABELS[data.genderRestriction])
  }
  if (data.floors !== undefined) await modal.locator('#floors').fill(String(data.floors))
  if (data.description !== undefined) await modal.locator('#description').fill(data.description)
}

async function save(page: Page) {
  await form(page).getByRole('button', { name: 'Lưu' }).click()
}

test.describe('Admin - Quản lý tòa nhà', () => {
  test('[TC_BLD_01] Hiển thị danh sách tòa nhà', async ({ page, api }) => {
    const building = await api.createBuilding({ genderRestriction: 'FEMALE', floors: 7 })
    await page.goto('/buildings')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tòa nhà')
    for (const header of ['Mã tòa', 'Tên tòa nhà', 'Đối tượng', 'Số tầng', 'Mô tả']) {
      await expect(page.getByRole('columnheader', { name: header, exact: true })).toBeVisible()
    }
    const row = await findRowAcrossPages(page, building.code)
    await expect(row).toContainText(building.name)
    await expect(row).toContainText('Nữ')
    await expect(row).toContainText('7')
    await expect(row).toContainText(building.description!)
  })

  test('[TC_BLD_02] Thêm tòa nhà mới với giá trị mặc định', async ({ page, api }) => {
    const data = buildingData()
    await openCreate(page)
    const modal = form(page)
    await expect(modal.locator('#genderRestriction')).toHaveText('Không giới hạn')
    await expect(modal.locator('#floors')).toHaveValue('5')
    await fill(page, { code: data.code, name: data.name, description: data.description })
    await save(page)

    await expectToast(page, 'Thêm tòa nhà thành công')
    await expect(modal).toBeHidden()
    const created = await api.findBuildingByCode(data.code)
    expect(created).toMatchObject({ name: data.name, genderRestriction: 'ANY', floors: 5 })
    api.trackBuilding(created!.id)
    const row = await findRowAcrossPages(page, data.code)
    await expect(row).toContainText('Không giới hạn')
  })

  test('[TC_BLD_03] Bỏ trống mã và tên tòa nhà', async ({ page }) => {
    await openCreate(page)
    await save(page)
    await expect(fieldError(form(page), 'Vui lòng nhập mã tòa nhà')).toBeVisible()
    await expect(fieldError(form(page), 'Vui lòng nhập tên tòa nhà')).toBeVisible()
  })

  test('[TC_BLD_04] Mã tòa nhà vượt quá 20 ký tự', async ({ page }) => {
    await openCreate(page)
    await fill(page, buildingData({ code: 'A'.repeat(21) }))
    await save(page)
    await expect(fieldError(form(page), 'Mã tòa nhà tối đa 20 ký tự')).toBeVisible()
  })

  test('[TC_BLD_05] Không cho phép trùng mã tòa nhà', async ({ page, api }) => {
    const existing = await api.createBuilding()
    await openCreate(page)
    await fill(page, buildingData({ code: existing.code }))
    await save(page)

    await expectToast(page, 'Building code already exists')
    await expect(form(page)).toBeVisible()
  })

  test('[TC_BLD_06] Cập nhật tòa nhà', async ({ page, api }) => {
    const building = await api.createBuilding()
    await page.goto('/buildings')
    const row = await findRowAcrossPages(page, building.code)
    await rowAction(page, row, 'Chỉnh sửa')
    const modal = form(page)
    await expect(modal).toContainText('Cập nhật tòa nhà')
    await expect(modal.locator('#code')).toHaveValue(building.code)

    await fill(page, { name: `${building.name} (sửa)`, genderRestriction: 'MALE', floors: 9 })
    await save(page)

    await expectToast(page, 'Cập nhật tòa nhà thành công')
    const updated = tableRow(page, building.code)
    await expect(updated).toContainText(`${building.name} (sửa)`)
    await expect(updated).toContainText('Nam')
    await expect(updated).toContainText('9')
  })

  test('[TC_BLD_07] Xóa tòa nhà chưa có phòng', async ({ page, api }) => {
    const building = await api.createBuilding()
    await page.goto('/buildings')
    const row = await findRowAcrossPages(page, building.code)
    await rowAction(page, row, 'Xóa')
    await expect(page.getByText(`Bạn có chắc chắn muốn xóa tòa nhà ${building.name}?`)).toBeVisible()
    await confirm(page, 'Xóa tòa nhà', 'Xóa')

    await expectToast(page, 'Đã xóa tòa nhà')
    await expect(tableRow(page, building.code)).toHaveCount(0)
    expect(await api.findBuildingByCode(building.code)).toBeNull()
  })

  test('[TC_BLD_08] Không cho phép xóa tòa nhà còn phòng', async ({ page, api }) => {
    const { building } = await api.createHousing()
    await page.goto('/buildings')
    const row = await findRowAcrossPages(page, building.code)
    await rowAction(page, row, 'Xóa')
    await dialog(page, 'Xóa tòa nhà').getByRole('button', { name: 'Xóa', exact: true }).click()

    await expectToast(page, 'Cannot delete a building that still has rooms')
    expect(await api.findBuildingByCode(building.code)).not.toBeNull()
  })

  test('[TC_BLD_09] Bỏ trống số tầng', async ({ page }) => {
    await openCreate(page)
    await fill(page, buildingData())
    await form(page).locator('#floors').fill('')
    await save(page)
    await expect(fieldError(form(page), 'Vui lòng nhập số tầng')).toBeVisible()
  })

  test('[TC_BLD_10] Số tầng nhỏ hơn 1 bị chặn', async ({ page, api }) => {
    const data = buildingData({ floors: 0 })
    await openCreate(page)
    await fill(page, data)
    await save(page)

    const floors = form(page).locator('#floors')
    expect(await floors.evaluate((el: HTMLInputElement) => el.validity.rangeUnderflow)).toBe(true)
    await expect(form(page)).toBeVisible()
    expect(await api.findBuildingByCode(data.code)).toBeNull()
  })
})
