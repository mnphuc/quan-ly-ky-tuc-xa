import type { Locator, Page } from '@playwright/test'

export class AppShell {
  readonly heading: Locator
  readonly userMenu: Locator

  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 })
    this.userMenu = page.locator('header').getByRole('button').last()
  }

  navLink(title: string) {
    return this.page.locator('[data-sidebar="menu-button"]').filter({ hasText: title })
  }

  async navigate(title: string) {
    await this.navLink(title).click()
  }

  async logout() {
    await this.userMenu.click()
    await this.page.getByRole('menuitem', { name: 'Đăng xuất' }).click()
  }
}
