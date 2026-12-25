import { adminTest as test, authState, expect } from '../../fixtures'
import { KtxApi, login } from '../../utils/api'
import { env } from '../../utils/env'
import { isoDate } from '../../utils/data'
import type { PageResponse, User } from '../../utils/types'

type Application = { id: number; contractId: number; status: string; studentId: number }
const path = 'contracts/applications'

test('Đăng ký, xét duyệt và chuyển phòng cập nhật cả hai phòng', async ({ page, browser, api }) => {
  const student = await api.createStudentAccount()
  const { building, room } = await api.createHousing({}, { capacity: 1 })
  const target = await api.createRoom(building.id, { capacity: 1 })
  const portal = await browser.newPage({
    baseURL: env.studentUrl,
    storageState: authState(env.studentUrl, student.token, student.user),
  })
  const asStudent = await KtxApi.create(student.token)
  try {
    await portal.goto('/applications')
    await portal.getByRole('button', { name: 'Đăng ký chỗ ở' }).click()
    await portal.locator('#room').selectOption(String(room.id))
    await portal.locator('#endDate').fill(isoDate(90))
    await portal.locator('#reason').fill('Đăng ký học kỳ mới')
    await portal.getByRole('button', { name: 'Gửi đơn' }).click()
    await expect(portal.getByRole('row').filter({ hasText: room.roomNumber })).toContainText(
      'Chờ duyệt',
    )
    const first = (await asStudent.get<PageResponse<Application>>(path)).content[0]
    await expect(
      asStudent.put(path + '/' + first.id + '/review', { approve: true }),
    ).rejects.toMatchObject({ status: 403 })
    expect((await api.getRoom(room.id)).currentOccupancy).toBe(0)
    await page.goto('/')
    await page.getByRole('link', { name: /Đơn nội trú chờ duyệt/ }).click()
    await expect(page).toHaveURL(/\/applications$/)
    await page
      .getByRole('row')
      .filter({ hasText: student.student.studentCode })
      .getByText('Xét đơn')
      .click()
    await page.locator('#deposit').fill('1000000')
    await page.getByText('Duyệt và lập hợp đồng').click()
    await expect(page.getByRole('dialog')).toBeHidden()
    const active = (await api.listContracts({ studentId: student.student.id, status: 'ACTIVE' }))
      .content[0]
    expect(active.deposit).toBe(1000000)
    expect((await api.getRoom(room.id)).status).toBe('FULL')
    await expect(
      api.put(path + '/' + first.id + '/review', { approve: true }),
    ).rejects.toMatchObject({ status: 409 })
    await portal.reload()
    await portal.getByRole('button', { name: 'Xin chuyển phòng' }).click()
    await portal.locator('#room').selectOption(String(target.id))
    await portal.locator('#reason').fill('Chuyển sang phòng mới')
    await portal.getByRole('button', { name: 'Gửi đơn' }).click()
    await expect(portal.getByRole('row').filter({ hasText: target.roomNumber })).toContainText(
      'Chờ duyệt',
    )
    await page.reload()
    await page
      .getByRole('row')
      .filter({ hasText: student.student.studentCode })
      .getByText('Xét đơn')
      .click()
    await page.getByText('Duyệt chuyển phòng').click()
    await expect(page.getByRole('dialog')).toBeHidden()
    expect((await api.getRoom(room.id)).currentOccupancy).toBe(0)
    expect((await api.getRoom(target.id)).currentOccupancy).toBe(1)
    const result = await api.listContracts({ studentId: student.student.id, status: 'ACTIVE' })
    expect(result.totalElements).toBe(1)
    expect(result.content[0]).toMatchObject({
      roomId: target.id,
      deposit: active.deposit,
      endDate: active.endDate,
    })
  } finally {
    await portal.close()
    await asStudent.dispose()
  }
})

test('Rút đơn, từ chối, kiểm tra chủ đơn và kỳ điện nước đã chốt', async ({ api }) => {
  const a = await api.createStudentAccount()
  const b = await api.createStudentAccount()
  const { room, building } = await api.createHousing()
  const next = await api.createRoom(building.id)
  const one = await KtxApi.create(a.token),
    two = await KtxApi.create(b.token)
  try {
    const submit = () =>
      one.post<Application>(path, {
        roomId: room.id,
        startDate: isoDate(),
        endDate: isoDate(90),
        reason: 'Đăng ký',
      })
    const first = await submit()
    await expect(submit()).rejects.toMatchObject({ status: 409 })
    expect((await two.get<PageResponse<Application>>(path)).totalElements).toBe(0)
    await expect(two.put(path + '/' + first.id + '/cancel')).rejects.toMatchObject({ status: 403 })
    await one.put(path + '/' + first.id + '/cancel')
    const second = await submit()
    await expect(
      api.put(path + '/' + second.id + '/review', { approve: false }),
    ).rejects.toMatchObject({ status: 400 })
    await api.put(path + '/' + second.id + '/review', { approve: false, note: 'Sai kỳ' })
    const c = await api.createActiveContract(a.student.id, room.id)
    const now = new Date()
    const invoice = await api.generateInvoice(c, {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      electricityOld: 0,
      electricityNew: 12,
      waterOld: 0,
      waterNew: 1,
    })
    await expect(
      one.post(path, { roomId: next.id, sourceId: c.id, reason: 'Chuyển' }),
    ).rejects.toMatchObject({ status: 409 })
    const results = await Promise.allSettled([
      api.payInvoice(invoice.id),
      api.payInvoice(invoice.id),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  } finally {
    await one.dispose()
    await two.dispose()
  }
})

test('Đồng bộ tài khoản, mã khôi phục một lần và đổi mật khẩu', async ({ api }) => {
  const a = await api.createStudentAccount()
  const username = a.username
  const old = await KtxApi.create(a.token)
  try {
    await api.put('students/' + a.student.id, {
      fullName: 'Sinh viên đã sửa',
      email: username + '@example.com',
    })
    await expect(old.get('auth/me')).rejects.toMatchObject({ status: 401 })
    const user = await login(username, a.password)
    expect(user.user.fullName).toBe('Sinh viên đã sửa')
    const code = await api.post<string>('auth/users/' + user.user.id + '/recovery')
    const password = 'New-' + username
    await api.post('auth/reset-password', { username, code, password })
    await expect(
      api.post('auth/reset-password', { username, code, password: a.password }),
    ).rejects.toMatchObject({ status: 400 })
    const fresh = await KtxApi.create((await login(username, password)).accessToken)
    try {
      await fresh.put('auth/password', { currentPassword: password, password: a.password })
      await expect(fresh.get<User>('auth/me')).rejects.toMatchObject({ status: 401 })
      expect((await login(username, a.password)).user.id).toBe(a.user.id)
    } finally {
      await fresh.dispose()
    }
  } finally {
    await old.dispose()
  }
})
