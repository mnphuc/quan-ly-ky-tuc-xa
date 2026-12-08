import { adminTest as test, expect } from '../../fixtures'
import { ContractsPage } from '../../pages/admin/ContractsPage'
import { isoDate, uid, viDate, vnd } from '../../utils/data'
import { chooseOption, confirm, expectToast, fieldError, rowAction, rowActionItems, waitForTable } from '../../utils/ui'

test.describe('Admin - Quản lý hợp đồng', () => {
  test('[TC_CON_01] Hiển thị danh sách hợp đồng', async ({ page, api }) => {
    const { room } = await api.createHousing()
    const student = await api.createStudent()
    const contract = await api.createContract({ studentId: student.id, roomId: room.id, deposit: 2000000 })
    const contracts = new ContractsPage(page)
    await contracts.goto()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hợp đồng')
    await expect(contracts.statusFilter).toHaveText('Tất cả trạng thái')
    for (const header of ['Mã hợp đồng', 'Sinh viên', 'Phòng', 'Thời hạn', 'Phí / tháng', 'Đặt cọc', 'Trạng thái', 'Bản đã ký']) {
      await expect(page.getByRole('columnheader', { name: header, exact: true })).toBeVisible()
    }
    const row = contracts.row(contract.contractCode)
    await expect(row).toContainText(student.fullName)
    await expect(row).toContainText(`${room.buildingName} - ${room.roomNumber}`)
    await expect(row).toContainText(`${viDate(contract.startDate)} - ${viDate(contract.endDate)}`)
    await expect(row).toContainText(vnd(room.pricePerMonth))
    await expect(row).toContainText(vnd(2000000))
    await expect(row).toContainText('Chờ duyệt')
    await expect(row).toContainText('Chưa có')
  })

  test('[TC_CON_02] Tạo hợp đồng mới hợp lệ', async ({ page, api }) => {
    const { room } = await api.createHousing({}, { pricePerMonth: 750000 })
    const student = await api.createStudent()
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await contracts.createButton.click()
    await contracts.selectStudent(student)
    await contracts.selectRoom(room)
    await contracts.fillDates(isoDate(0), isoDate(150))
    await contracts.form().locator('#deposit').fill('1500000')
    await contracts.submit()

    await expectToast(page, 'Tạo hợp đồng thành công')
    await expect(contracts.form()).toBeHidden()
    const created = (await api.listContracts({ studentId: student.id })).content[0]
    api.trackContract(created.id)
    expect(created).toMatchObject({ status: 'PENDING', monthlyFee: 750000, deposit: 1500000 })
    expect(created.contractCode).toMatch(/^HD\d{8}-[A-Z0-9]{6}$/)
    await expect(contracts.row(created.contractCode)).toContainText('Chờ duyệt')
    expect((await api.getRoom(room.id)).currentOccupancy).toBe(1)
  })

  test('[TC_CON_03] Bỏ trống các trường bắt buộc khi tạo hợp đồng', async ({ page }) => {
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await contracts.createButton.click()
    await contracts.submit()

    for (const message of [
      'Vui lòng chọn sinh viên',
      'Vui lòng chọn phòng',
      'Vui lòng chọn ngày bắt đầu',
      'Vui lòng chọn ngày kết thúc',
    ]) {
      await expect(fieldError(contracts.form(), message)).toBeVisible()
    }
  })

  test('[TC_CON_04] Ngày kết thúc phải sau ngày bắt đầu', async ({ page, api }) => {
    const { room } = await api.createHousing()
    const student = await api.createStudent()
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await contracts.createButton.click()
    await contracts.selectStudent(student)
    await contracts.selectRoom(room)
    await contracts.fillDates(isoDate(10), isoDate(10))
    await contracts.submit()

    await expect(fieldError(contracts.form(), 'Ngày kết thúc phải sau ngày bắt đầu')).toBeVisible()
    expect((await api.listContracts({ studentId: student.id })).totalElements).toBe(0)
  })

  test('[TC_CON_05] Sinh viên đã có hợp đồng còn hiệu lực không được tạo thêm', async ({ page, api }) => {
    const first = await api.createHousing()
    const second = await api.createHousing()
    const student = await api.createStudent()
    await api.createContract({ studentId: student.id, roomId: first.room.id })
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await contracts.createButton.click()
    await contracts.selectStudent(student)
    await contracts.selectRoom(second.room)
    await contracts.fillDates(isoDate(0), isoDate(90))
    await contracts.submit()

    await expectToast(page, 'Student already has an open contract')
    expect((await api.getRoom(second.room.id)).currentOccupancy).toBe(0)
  })

  test('[TC_CON_06] Giới tính sinh viên không phù hợp với tòa nhà', async ({ page, api }) => {
    const { room } = await api.createHousing({ genderRestriction: 'MALE' })
    const student = await api.createStudent({ gender: 'FEMALE' })
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await contracts.createButton.click()
    await contracts.selectStudent(student)
    await contracts.selectRoom(room)
    await contracts.fillDates(isoDate(0), isoDate(90))
    await contracts.submit()

    await expectToast(page, 'Room gender restriction does not match the student')
    expect((await api.listContracts({ studentId: student.id })).totalElements).toBe(0)
  })

  test('[TC_CON_07] Tìm sinh viên không tồn tại trong ô chọn sinh viên', async ({ page }) => {
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await contracts.createButton.click()
    const input = contracts.form().locator('#studentId')
    await input.click()
    await input.fill(`KHONG-CO-${uid()}`)

    await expect(page.getByRole('listbox')).toContainText('Không tìm thấy sinh viên')
  })

  test('[TC_CON_08] Phòng đã đầy hoặc đang bảo trì không có trong danh sách chọn', async ({ page, api }) => {
    const { building, room: available } = await api.createHousing()
    const full = await api.createRoom(building.id, { capacity: 1 })
    await api.createContract({ studentId: (await api.createStudent()).id, roomId: full.id })
    const maintenance = await api.createRoom(building.id)
    await api.updateRoom(maintenance.id, {
      buildingId: building.id,
      roomNumber: maintenance.roomNumber,
      floor: 1,
      roomType: 'STANDARD',
      capacity: 4,
      pricePerMonth: 500000,
      status: 'MAINTENANCE',
    })
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await contracts.createButton.click()
    await contracts.form().locator('#roomId').click()

    const options = page.getByRole('option')
    await expect(options.filter({ hasText: `${building.name} - ${available.roomNumber}` })).toHaveCount(1)
    await expect(options.filter({ hasText: `${building.name} - ${full.roomNumber}` })).toHaveCount(0)
    await expect(options.filter({ hasText: `${building.name} - ${maintenance.roomNumber}` })).toHaveCount(0)
  })

  test('[TC_CON_09] Duyệt hợp đồng đang chờ duyệt', async ({ page, api }) => {
    const { room } = await api.createHousing()
    const student = await api.createStudent()
    const contract = await api.createContract({ studentId: student.id, roomId: room.id })
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await rowAction(page, contracts.row(contract.contractCode), 'Duyệt hợp đồng')
    await expect(page.getByText(`Xác nhận duyệt hợp đồng ${contract.contractCode}?`)).toBeVisible()
    await confirm(page, 'Duyệt hợp đồng', 'Duyệt')

    await expectToast(page, 'Đã duyệt hợp đồng')
    await expect(contracts.row(contract.contractCode)).toContainText('Đang hiệu lực')
    await contracts.row(contract.contractCode).getByRole('button', { name: 'Thao tác' }).click()
    await expect(rowActionItems(page).filter({ hasText: 'Duyệt hợp đồng' })).toHaveCount(0)
    await expect(rowActionItems(page).filter({ hasText: 'Chấm dứt hợp đồng' })).toHaveCount(1)
  })

  test('[TC_CON_10] Chấm dứt hợp đồng đang hiệu lực và trả chỗ phòng', async ({ page, api }) => {
    const { room } = await api.createHousing()
    const student = await api.createStudent()
    const contract = await api.createActiveContract(student.id, room.id)
    expect((await api.getRoom(room.id)).currentOccupancy).toBe(1)
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await rowAction(page, contracts.row(contract.contractCode), 'Chấm dứt hợp đồng')
    await expect(page.getByText(`Bạn có chắc chắn muốn chấm dứt hợp đồng ${contract.contractCode}?`)).toBeVisible()
    await confirm(page, 'Chấm dứt hợp đồng', 'Chấm dứt')

    await expectToast(page, 'Đã chấm dứt hợp đồng')
    await expect(contracts.row(contract.contractCode)).toContainText('Đã chấm dứt')
    expect((await api.getRoom(room.id)).currentOccupancy).toBe(0)
  })

  test('[TC_CON_11] Chấm dứt hợp đồng đang chờ duyệt', async ({ page, api }) => {
    const { room } = await api.createHousing()
    const student = await api.createStudent()
    const contract = await api.createContract({ studentId: student.id, roomId: room.id })
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await rowAction(page, contracts.row(contract.contractCode), 'Chấm dứt hợp đồng')
    await confirm(page, 'Chấm dứt hợp đồng', 'Chấm dứt')

    await expectToast(page, 'Đã chấm dứt hợp đồng')
    await expect(contracts.row(contract.contractCode)).toContainText('Đã chấm dứt')
    expect((await api.getRoom(room.id)).currentOccupancy).toBe(0)
  })

  test('[TC_CON_12] Hợp đồng đã chấm dứt không còn thao tác Duyệt / Chấm dứt', async ({ page, api }) => {
    const { room } = await api.createHousing()
    const student = await api.createStudent()
    const contract = await api.createContract({ studentId: student.id, roomId: room.id })
    await api.terminateContract(contract.id)
    const contracts = new ContractsPage(page)
    await contracts.goto()
    await contracts.row(contract.contractCode).getByRole('button', { name: 'Thao tác' }).click()

    const items = rowActionItems(page)
    await expect(items.filter({ hasText: 'Soạn & in hợp đồng' })).toHaveCount(1)
    await expect(items.filter({ hasText: 'Tải lên bản đã ký' })).toHaveCount(1)
    await expect(items.filter({ hasText: 'Duyệt hợp đồng' })).toHaveCount(0)
    await expect(items.filter({ hasText: 'Chấm dứt hợp đồng' })).toHaveCount(0)
  })

  test('[TC_CON_13] Lọc hợp đồng theo trạng thái', async ({ page, api }) => {
    const { building } = await api.createHousing()
    const pendingRoom = await api.createRoom(building.id)
    const activeRoom = await api.createRoom(building.id)
    const pending = await api.createContract({ studentId: (await api.createStudent()).id, roomId: pendingRoom.id })
    const active = await api.createActiveContract((await api.createStudent()).id, activeRoom.id)
    const contracts = new ContractsPage(page)
    await contracts.goto()

    await chooseOption(page, contracts.statusFilter, 'Chờ duyệt')
    await waitForTable(page)
    await expect(contracts.row(pending.contractCode)).toBeVisible()
    await expect(contracts.row(active.contractCode)).toHaveCount(0)
    const rows = page.locator('tbody tr')
    for (let i = 0; i < (await rows.count()); i += 1) {
      await expect(rows.nth(i)).toContainText('Chờ duyệt')
    }

    await chooseOption(page, contracts.statusFilter, 'Đang hiệu lực')
    await waitForTable(page)
    await expect(contracts.row(active.contractCode)).toBeVisible()
    await expect(contracts.row(pending.contractCode)).toHaveCount(0)
  })
})
