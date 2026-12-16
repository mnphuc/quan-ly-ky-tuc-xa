import { EMPTY_STATE, TOKEN_KEY, expect, test } from '../../fixtures'
import { AppShell } from '../../pages/AppShell'
import { LoginPage } from '../../pages/LoginPage'
import { RegisterPage } from '../../pages/student/RegisterPage'
import { login } from '../../utils/api'
import { registerData } from '../../utils/data'
import { env } from '../../utils/env'
import { expectToast, fieldError } from '../../utils/ui'

test.use({ storageState: EMPTY_STATE })

test.describe('Sinh viên - Đăng ký / Đăng nhập', () => {
  test('[TC_SAUTH_01] Đăng ký tài khoản sinh viên thành công', async ({ page, api }) => {
    const data = registerData({ gender: 'FEMALE' })
    const register = new RegisterPage(page)
    await register.goto()
    await expect(page.getByText('Tạo tài khoản sinh viên cho hệ thống quản lý ký túc xá PTIT')).toBeVisible()
    await register.register(data)

    await expectToast(page, 'Đăng ký thành công, vui lòng đăng nhập')
    await expect(page).toHaveURL(/\/login$/)
    const auth = await login(data.username, data.password)
    expect(auth.user).toMatchObject({ role: 'STUDENT', fullName: data.fullName, email: data.email })
    const student = await api.findStudentByCode(data.studentCode)
    if (student) api.trackStudent(student.id)
    expect(student).toMatchObject({ userId: auth.user.id, gender: 'FEMALE', className: data.className })
  })

  test('[TC_SAUTH_02] Bỏ trống các trường bắt buộc khi đăng ký', async ({ page }) => {
    const register = new RegisterPage(page)
    await register.goto()
    await register.submit.click()

    for (const message of [
      'Tên đăng nhập tối thiểu 3 ký tự',
      'Vui lòng nhập email',
      'Mật khẩu tối thiểu 6 ký tự',
      'Vui lòng nhập lại mật khẩu',
      'Vui lòng nhập họ tên',
      'Vui lòng nhập mã sinh viên',
      'Vui lòng chọn giới tính',
    ]) {
      await expect(fieldError(page, message)).toBeVisible()
    }
    await expect(page).toHaveURL(/\/register$/)
  })

  test('[TC_SAUTH_03] Mật khẩu nhập lại không khớp', async ({ page }) => {
    const register = new RegisterPage(page)
    await register.goto()
    await register.register({ ...registerData(), confirmPassword: 'KhacMatKhau1' })
    await expect(fieldError(page, 'Mật khẩu nhập lại không khớp')).toBeVisible()
  })

  test('[TC_SAUTH_04] Tên đăng nhập, mật khẩu quá ngắn và số điện thoại sai', async ({ page }) => {
    const register = new RegisterPage(page)
    await register.goto()
    await register.register(registerData({ username: 'ab', password: '12345', phone: '01234' }))

    await expect(fieldError(page, 'Tên đăng nhập tối thiểu 3 ký tự')).toBeVisible()
    await expect(fieldError(page, 'Mật khẩu tối thiểu 6 ký tự')).toBeVisible()
    await expect(fieldError(page, 'Số điện thoại không hợp lệ')).toBeVisible()
  })

  test('[TC_SAUTH_05] Tên đăng nhập đã tồn tại', async ({ page, api }) => {
    const existing = await api.createStudentAccount()
    const register = new RegisterPage(page)
    await register.goto()
    await register.register(registerData({ username: existing.username }))

    await expectToast(page, 'Username already exists')
    await expect(page).toHaveURL(/\/register$/)
  })

  test('[TC_SAUTH_06] Email đã được sử dụng', async ({ page, api }) => {
    const existing = await api.createStudentAccount()
    const register = new RegisterPage(page)
    await register.goto()
    await register.register(registerData({ email: existing.user.email }))

    await expectToast(page, 'Email already exists')
  })

  test('[TC_SAUTH_07] Mã sinh viên đã tồn tại', async ({ page, api }) => {
    const existing = await api.createStudent()
    const register = new RegisterPage(page)
    await register.goto()
    await register.register(registerData({ studentCode: existing.studentCode }))

    await expectToast(page, 'Student code already exists')
  })

  test('[TC_SAUTH_08] Sinh viên đăng nhập thành công', async ({ page, api }) => {
    const account = await api.createStudentAccount()
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await expect(page.getByText('Cổng sinh viên ký túc xá PTIT')).toBeVisible()
    await loginPage.login(account.username, account.password)

    await expectToast(page, 'Đăng nhập thành công')
    await expect(page).toHaveURL(`${env.studentUrl}/`)
    await expect(page.getByText(`Xin chào ${account.user.fullName}`)).toBeVisible()
    await expect(page.locator('header')).toContainText('Sinh viên')
  })

  test('[TC_SAUTH_09] Sinh viên đăng nhập sai mật khẩu', async ({ page, api }) => {
    const account = await api.createStudentAccount()
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login(account.username, 'SaiMatKhau!')

    await expectToast(page, 'Invalid username or password')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('[TC_SAUTH_10] Tài khoản quản trị không được vào cổng sinh viên', async ({ page }) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login(env.adminUsername, env.adminPassword)

    await expectToast(page, 'Tài khoản không có quyền truy cập cổng sinh viên')
    await expect(page).toHaveURL(/\/login$/)
    expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeNull()
  })

  test('[TC_SAUTH_11] Chuyển qua lại giữa trang Đăng nhập và Đăng ký', async ({ page }) => {
    await new LoginPage(page).goto()
    await page.getByRole('link', { name: 'Đăng ký' }).click()
    await expect(page).toHaveURL(/\/register$/)
    await page.getByRole('link', { name: 'Đăng nhập' }).click()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('[TC_SAUTH_12] Sinh viên đăng xuất', async ({ page, api }) => {
    const account = await api.createStudentAccount()
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login(account.username, account.password)
    await expect(page).toHaveURL(`${env.studentUrl}/`)

    await new AppShell(page).logout()
    await expect(page).toHaveURL(/\/login$/)
    await page.goto('/my-contract')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('[TC_SAUTH_14] Đăng nhập xong quay lại trang đang truy cập trước đó', async ({ page, api }) => {
    const account = await api.createStudentAccount()
    await page.goto('/my-invoices')
    await expect(page).toHaveURL(/\/login$/)

    await new LoginPage(page).login(account.username, account.password)
    await expect(page).toHaveURL(/\/my-invoices$/)
    await expect(new AppShell(page).heading).toHaveText('Hóa đơn của tôi')
  })

  test('[TC_SAUTH_13] Chưa đăng nhập không truy cập được trang của sinh viên', async ({ page }) => {
    for (const path of ['/', '/my-contract', '/my-invoices']) {
      await page.goto(path)
      await expect(page).toHaveURL(/\/login$/)
    }
  })
})
