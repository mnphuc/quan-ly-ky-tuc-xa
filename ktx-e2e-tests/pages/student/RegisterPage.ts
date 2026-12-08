import type { Locator, Page } from '@playwright/test'
import { GENDER_LABELS } from '../labels'
import type { RegisterRequest } from '../../utils/types'
import { chooseOption } from '../../utils/ui'

export class RegisterPage {
  readonly submit: Locator

  constructor(readonly page: Page) {
    this.submit = page.getByRole('button', { name: 'Đăng ký', exact: true })
  }

  async goto() {
    await this.page.goto('/register')
  }

  async fill(data: Partial<RegisterRequest> & { confirmPassword?: string }) {
    const fields: Array<[keyof typeof data, string]> = [
      ['username', '#username'],
      ['email', '#email'],
      ['password', '#password'],
      ['confirmPassword', '#confirmPassword'],
      ['fullName', '#fullName'],
      ['studentCode', '#studentCode'],
      ['dateOfBirth', '#dateOfBirth'],
      ['phone', '#phone'],
      ['faculty', '#faculty'],
      ['className', '#className'],
      ['hometown', '#hometown'],
    ]
    const values = { confirmPassword: data.password, ...data }
    for (const [key, selector] of fields) {
      const value = values[key]
      if (value !== undefined) await this.page.locator(selector).fill(String(value))
    }
    if (data.gender) {
      await chooseOption(this.page, this.page.locator('#gender'), GENDER_LABELS[data.gender])
    }
  }

  async register(data: Partial<RegisterRequest> & { confirmPassword?: string }) {
    await this.fill(data)
    await this.submit.click()
  }
}
