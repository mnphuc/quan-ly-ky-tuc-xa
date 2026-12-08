import { EMPTY_STATE, TOKEN_KEY, USER_KEY, authState, expect, test } from '../../fixtures'
import { AppShell } from '../../pages/AppShell'
import { LoginPage } from '../../pages/LoginPage'
import { env } from '../../utils/env'
import { expectToast, fieldError } from '../../utils/ui'

test.use({ storageState: EMPTY_STATE })

test.describe('Admin - Đăng nhập / Đăng xuất', () => {
  test('[TC_AUTH_01] Đăng nhập thành công bằng tài khoản quản trị', async ({ page }) => {
    const login = new LoginPage(page)
    await login.goto()
    await expect(page.getByText('Trang quản lý ký túc xá PTIT')).toBeVisible()
    await login.login(env.adminUsername, env.adminPassword)

    await expectToast(page, 'Đăng nhập thành công')
    await expect(page).toHaveURL(`${env.adminUrl}/`)
    await expect(new AppShell(page).heading).toHaveText('Tổng quan')
    await expect(page.locator('header')).toContainText('Quản trị viên')
    expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeTruthy()
  })

  test('[TC_AUTH_02] Đăng nhập sai mật khẩu', async ({ page }) => {
    const login = new LoginPage(page)
    await login.goto()
    await login.login(env.adminUsername, 'sai-mat-khau')

    await expectToast(page, 'Invalid username or password')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('[TC_AUTH_03] Đăng nhập với tên đăng nhập không tồn tại', async ({ page }) => {
    const login = new LoginPage(page)
    await login.goto()
    await login.login(`khong_ton_tai_${Date.now()}`, 'bat-ky')

    await expectToast(page, 'Invalid username or password')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('[TC_AUTH_04] Bỏ trống tên đăng nhập và mật khẩu', async ({ page }) => {
    const login = new LoginPage(page)
    await login.goto()
    await login.submit.click()

    await expect(fieldError(page, 'Vui lòng nhập tên đăng nhập')).toBeVisible()
    await expect(fieldError(page, 'Vui lòng nhập mật khẩu')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('[TC_AUTH_05] Tài khoản sinh viên không được vào trang quản lý', async ({ page, api }) => {
    const account = await api.createStudentAccount()
    const login = new LoginPage(page)
    await login.goto()
    await login.login(account.username, account.password)

    await expectToast(page, 'Tài khoản không có quyền truy cập trang quản lý')
    await expect(page).toHaveURL(/\/login$/)
    expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeNull()
  })

  test('[TC_AUTH_06] Truy cập trang cần đăng nhập sẽ chuyển về Đăng nhập rồi quay lại trang cũ', async ({ page }) => {
    test.fail(true, 'BUG-01: LoginPage luôn chuyển về "/" vì <Navigate to="/"> chạy trước navigate(redirectTo)')
    await page.goto('/rooms')
    await expect(page).toHaveURL(/\/login$/)

    await new LoginPage(page).login(env.adminUsername, env.adminPassword)
    await expect(page).toHaveURL(/\/rooms$/)
    await expect(new AppShell(page).heading).toHaveText('Phòng')
  })

  test('[TC_AUTH_07] Đăng xuất khỏi trang quản lý', async ({ page }) => {
    const login = new LoginPage(page)
    await login.goto()
    await login.login(env.adminUsername, env.adminPassword)
    await expect(page).toHaveURL(`${env.adminUrl}/`)

    await new AppShell(page).logout()
    await expect(page).toHaveURL(/\/login$/)
    expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeNull()
    expect(await page.evaluate((key) => localStorage.getItem(key), USER_KEY)).toBeNull()

    await page.goto('/students')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('[TC_AUTH_08] Đã đăng nhập thì vào /login sẽ chuyển về Tổng quan', async ({ browser, adminAuth }) => {
    const context = await browser.newContext({
      baseURL: env.adminUrl,
      storageState: authState(env.adminUrl, adminAuth.accessToken, adminAuth.user),
    })
    const page = await context.newPage()
    await page.goto('/login')
    await expect(page).toHaveURL(`${env.adminUrl}/`)
    await expect(new AppShell(page).heading).toHaveText('Tổng quan')
    await context.close()
  })

  test('[TC_AUTH_09] Token không hợp lệ bị đăng xuất và chuyển về Đăng nhập', async ({ browser, adminAuth }) => {
    const context = await browser.newContext({
      baseURL: env.adminUrl,
      storageState: authState(env.adminUrl, 'token-khong-hop-le', adminAuth.user),
    })
    const page = await context.newPage()
    await page.goto('/students')
    await expect(page).toHaveURL(/\/login$/)
    expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeNull()
    await context.close()
  })

  test('[TC_AUTH_10] Ô mật khẩu được che ký tự', async ({ page }) => {
    const login = new LoginPage(page)
    await login.goto()
    await expect(login.password).toHaveAttribute('type', 'password')
    await expect(login.username).toBeFocused()
  })
})
