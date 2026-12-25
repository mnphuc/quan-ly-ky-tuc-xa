import { randomUUID } from 'node:crypto'
import { adminTest as test, authState, expect } from '../../fixtures'
import { login } from '../../utils/api'
import { env } from '../../utils/env'

test('Quản lý nhân sự, phân quyền và thu hồi phiên đăng nhập', async ({
  page,
  browser,
  request,
  adminAuth,
}) => {
  const username = 'staff-' + randomUUID()
  const password = randomUUID()
  const users = env.apiUrl + '/auth/users'
  const headers = (token: string) => ({ Authorization: 'Bearer ' + token })
  const admin = headers(adminAuth.accessToken)
  const self = await request.patch(users + '/' + adminAuth.user.id, {
    headers: admin,
    data: { enabled: false },
  })
  expect(self.status()).toBe(403)

  await page.goto('/users')
  await page.getByRole('button', { name: 'Thêm nhân sự' }).click()
  await page.getByLabel('Họ và tên').fill('Kiểm thử phân quyền')
  await page.getByLabel('Email').fill(username + '@example.com')
  await page.getByLabel('Tên đăng nhập').fill(username)
  await page.getByLabel('Mật khẩu').fill(password)
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  const manager = await login(username, password)
  const target = users + '/' + manager.user.id
  try {
    expect(manager.user.role).toBe('MANAGER')
    expect((await request.get(users, { headers: headers(manager.accessToken) })).status()).toBe(403)
    const managerPage = await browser.newPage({
      baseURL: env.adminUrl,
      storageState: authState(env.adminUrl, manager.accessToken, manager.user),
    })
    await managerPage.goto('/users')
    await expect(managerPage).toHaveURL(env.adminUrl + '/')
    await expect(managerPage.getByRole('link', { name: 'Người dùng' })).toHaveCount(0)
    await managerPage.close()
    await page.getByRole('searchbox').fill(username)
    const action = page.getByRole('button', { name: 'Thao tác cho ' + username })
    await action.click()
    await page.getByRole('menuitem', { name: 'Đổi vai trò' }).click()
    await page.getByRole('button', { name: 'Xác nhận' }).click()
    await expect(page.getByRole('row').filter({ hasText: username })).toContainText('Quản trị viên')
    const me = (token: string) => request.get(env.apiUrl + '/auth/me', { headers: headers(token) })
    expect((await me(manager.accessToken)).status()).toBe(401)
    const promoted = await login(username, password)
    expect((await request.get(users, { headers: headers(promoted.accessToken) })).status()).toBe(
      200,
    )
    await action.click()
    await page.getByRole('menuitem', { name: 'Khóa tài khoản' }).click()
    await page.getByRole('button', { name: 'Xác nhận' }).click()
    await expect(page.getByRole('row').filter({ hasText: username })).toContainText('Đã khóa')
    await expect(login(username, password)).rejects.toMatchObject({ status: 403 })
    expect((await me(promoted.accessToken)).status()).toBe(401)
    await action.click()
    await page.getByRole('menuitem', { name: 'Mở khóa tài khoản' }).click()
    await page.getByRole('button', { name: 'Xác nhận' }).click()
    await expect(page.getByRole('row').filter({ hasText: username })).toContainText('Hoạt động')
    expect((await me(promoted.accessToken)).status()).toBe(401)
    expect((await login(username, password)).user.role).toBe('ADMIN')
  } finally {
    const cleanup = await request.patch(target, {
      headers: admin,
      data: { enabled: false, role: 'MANAGER' },
    })
    expect(cleanup.ok()).toBeTruthy()
  }
})
