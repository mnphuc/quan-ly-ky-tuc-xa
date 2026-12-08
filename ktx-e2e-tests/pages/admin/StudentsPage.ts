import { type Locator, type Page } from '@playwright/test'
import { GENDER_LABELS } from '../labels'
import type { StudentRequest } from '../../utils/types'
import { chooseOption, dialog, findRowAcrossPages, waitForTable } from '../../utils/ui'

export class StudentsPage {
  readonly search: Locator
  readonly addButton: Locator
  readonly importButton: Locator

  constructor(readonly page: Page) {
    this.search = page.getByPlaceholder('Tìm theo mã, họ tên, email...')
    this.addButton = page.getByRole('button', { name: 'Thêm sinh viên' })
    this.importButton = page.getByRole('button', { name: 'Nhập Excel' })
  }

  async goto() {
    await this.page.goto('/students')
    await waitForTable(this.page)
  }

  formDialog() {
    return dialog(this.page, /Thêm sinh viên|Cập nhật sinh viên/)
  }

  async searchFor(keyword: string) {
    const response = this.page.waitForResponse((res) => {
      const url = new URL(res.url())
      return (
        url.pathname.endsWith('/api/students') &&
        (url.searchParams.get('keyword') ?? '') === keyword.trim()
      )
    })
    await this.search.fill(keyword)
    await response
    await waitForTable(this.page)
  }

  async row(code: string) {
    await this.searchFor(code)
    return findRowAcrossPages(this.page, code)
  }

  async fillForm(data: Partial<StudentRequest>) {
    const form = this.formDialog()
    const text: Array<[keyof StudentRequest, string]> = [
      ['studentCode', '#studentCode'],
      ['fullName', '#fullName'],
      ['dateOfBirth', '#dateOfBirth'],
      ['phone', '#phone'],
      ['email', '#email'],
      ['faculty', '#faculty'],
      ['className', '#className'],
      ['hometown', '#hometown'],
    ]
    for (const [key, selector] of text) {
      const value = data[key]
      if (value !== undefined) await form.locator(selector).fill(String(value))
    }
    if (data.gender) {
      await chooseOption(this.page, form.locator('#gender'), GENDER_LABELS[data.gender])
    }
  }

  async submit() {
    await this.formDialog().getByRole('button', { name: 'Lưu' }).click()
  }
}
