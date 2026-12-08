import type { Locator, Page } from '@playwright/test'

export class LoginPage {
  readonly username: Locator
  readonly password: Locator
  readonly submit: Locator

  constructor(readonly page: Page) {
    this.username = page.locator('#username')
    this.password = page.locator('#password')
    this.submit = page.getByRole('button', { name: 'Đăng nhập', exact: true })
  }

  async goto() {
    await this.page.goto('/login')
  }

  async login(username: string, password: string) {
    await this.username.fill(username)
    await this.password.fill(password)
    await this.submit.click()
  }
}
