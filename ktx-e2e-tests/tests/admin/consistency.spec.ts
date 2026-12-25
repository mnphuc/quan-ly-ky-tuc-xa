import { adminTest as test, authState, expect } from '../../fixtures'
import { KtxApi, login } from '../../utils/api'
import { env } from '../../utils/env'
import { isoDate, roomData } from '../../utils/data'

const path = 'contracts/applications'

test('Hai đơn tranh chỗ cuối và kiểm tra ràng buộc sau duyệt', async ({ api }) => {
  const { building, room } = await api.createHousing({ genderRestriction: 'MALE' }, { capacity: 1 })
  const a = await api.createStudentAccount(),
    b = await api.createStudentAccount()
  const one = await KtxApi.create(a.token),
    two = await KtxApi.create(b.token)
  try {
    const data = { roomId: room.id, startDate: isoDate(), endDate: isoDate(90), reason: 'Đăng ký' }
    const requests = await Promise.all([one, two].map((c) => c.post<{ id: number }>(path, data)))
    const result = await Promise.allSettled(
      requests.map((r) => api.put(path + '/' + r.id + '/review', { approve: true })),
    )
    expect(result.filter((v) => v.status === 'fulfilled')).toHaveLength(1)
    const lost = result.findIndex((v) => v.status === 'rejected')
    await [one, two][lost].put(path + '/' + requests[lost].id + '/cancel')
    const winner = [a, b][1 - lost]
    expect((await api.getRoom(room.id)).currentOccupancy).toBe(1)
    await expect(
      api.updateRoom(room.id, roomData(building.id, { status: 'MAINTENANCE' })),
    ).rejects.toMatchObject({ status: 409 })
    await expect(
      api.put('students/' + winner.student.id, { gender: 'FEMALE' }),
    ).rejects.toMatchObject({ status: 409 })
    await expect(api.createRoom(building.id, { floor: building.floors + 1 })).rejects.toMatchObject(
      { status: 400 },
    )
    await expect(api.delete('students/' + winner.student.id)).rejects.toMatchObject({ status: 409 })
  } finally {
    await one.dispose()
    await two.dispose()
  }
})

test('Chuyển giữa tháng, không thu hai lần và giữ thông tin chứng từ', async ({
  api,
  adminAuth,
  page,
}) => {
  const now = new Date()
  const day = now.getDate(),
    year = now.getFullYear(),
    month = now.getMonth() + 1
  const days = new Date(year, month, 0).getDate()
  const { building, room } = await api.createHousing({}, { pricePerMonth: days * 20000 })
  const target = await api.createRoom(building.id, { pricePerMonth: days * 20000 })
  const a = await api.createStudentAccount()
  const student = await KtxApi.create(a.token)
  try {
    const c = await api.createContract({
      studentId: a.student.id,
      roomId: room.id,
      startDate: isoDate(1 - day),
    })
    await api.approveContract(c.id)
    const move = await student.post<{ id: number }>(path, {
      sourceId: c.id,
      roomId: target.id,
      reason: 'Chuyển phòng',
    })
    const approved = await api.put<{ contractId: number }>(path + '/' + move.id + '/review', {
      approve: true,
    })
    const reading = { year, month, electricityOld: 0, electricityNew: 10, waterOld: 0, waterNew: 1 }
    const bill = await api.generateInvoice({ id: approved.contractId, roomId: target.id }, reading)
    expect(bill.roomFee).toBe((days - day + 1) * 20000)
    if (day > 1) {
      await page.goto('/invoices')
      await page.getByRole('button', { name: 'Tạo hóa đơn' }).click()
      await page.locator('#contractId').click()
      await expect(page.getByRole('option').filter({ hasText: c.contractCode })).toBeVisible()
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      const old = await api.generateInvoice(c, reading)
      expect(old.roomFee + bill.roomFee).toBe(days * 20000)
    }
    await api.put('students/' + a.student.id, { fullName: 'Tên sau khi lập hóa đơn' })
    const paid = await api.payInvoice(bill.id)
    expect(paid).toMatchObject({ studentName: a.student.fullName, paidBy: adminAuth.user.id })
    await expect(
      api.saveReading({ ...reading, roomId: target.id, electricityNew: 11 }),
    ).rejects.toMatchObject({ status: 409 })
    const next = new Date(year, month, 1)
    await expect(
      api.saveReading({
        ...reading,
        year: next.getFullYear(),
        month: next.getMonth() + 1,
        roomId: target.id,
      }),
    ).rejects.toMatchObject({ status: 400 })
  } finally {
    await student.dispose()
  }
})

test('Cấp mã mô phỏng và đặt lại mật khẩu trên cổng sinh viên', async ({ api, page, browser }) => {
  const user = await api.createStudentAccount()
  await page.goto('/users')
  await page.getByRole('searchbox').fill(user.username)
  await page.getByRole('button', { name: 'Thao tác cho ' + user.username }).click()
  await page.getByRole('menuitem', { name: 'Cấp mã khôi phục' }).click()
  await page.getByRole('button', { name: 'Tạo mã' }).click()
  const code = await page.getByRole('dialog').locator('code').innerText()
  const portal = await browser.newPage({
    baseURL: env.studentUrl,
    storageState: authState(env.studentUrl, user.token, user.user),
  })
  try {
    await portal.goto('/my-contract')
    await portal.locator('header [aria-haspopup="menu"]').click()
    await portal.getByRole('menuitem', { name: 'Đổi mật khẩu' }).click()
    const dialog = portal.getByRole('dialog')
    await dialog.locator('#current').fill(user.password)
    await dialog.locator('#new').fill('PasswordChanged123')
    await dialog.locator('#confirm').fill('PasswordChanged123')
    await dialog.getByText('Lưu mật khẩu').click()
    await expect(portal).toHaveURL(/login/)
    await portal.getByText('Quên mật khẩu?').click()
    await dialog.locator('#reset-user').fill(user.username)
    await dialog.locator('#code').fill(code)
    await dialog.locator('#new').fill(user.password)
    await dialog.locator('#confirm').fill(user.password)
    await dialog.getByText('Lưu mật khẩu').click()
    await expect(dialog.getByRole('alert')).toBeVisible()
    const fresh = await api.post<string>('auth/users/' + user.user.id + '/recovery')
    await dialog.locator('#code').fill(fresh)
    await dialog.getByText('Lưu mật khẩu').click()
    await expect(dialog).toBeHidden()
    expect((await login(user.username, user.password)).user.id).toBe(user.user.id)
  } finally {
    await portal.close()
  }
})
