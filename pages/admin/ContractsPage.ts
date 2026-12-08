import { expect, type Locator, type Page } from '@playwright/test'
import { vnd } from '../../utils/data'
import type { Room, Student } from '../../utils/types'
import { chooseOption, dialog, tableRow, waitForTable } from '../../utils/ui'

export class ContractsPage {
  readonly createButton: Locator
  readonly statusFilter: Locator

  constructor(readonly page: Page) {
    this.createButton = page.getByRole('button', { name: 'Tạo hợp đồng' })
    this.statusFilter = page.locator('main').getByRole('combobox')
  }

  async goto() {
    await this.page.goto('/contracts')
    await waitForTable(this.page)
  }

  form() {
    return dialog(this.page, 'Tạo hợp đồng')
  }

  row(code: string) {
    return tableRow(this.page, code)
  }

  roomLabel(room: Room) {
    return `${room.buildingName} - ${room.roomNumber} (${vnd(room.pricePerMonth)}/tháng)`
  }

  async selectStudent(student: Pick<Student, 'studentCode' | 'fullName'>) {
    const input = this.form().locator('#studentId')
    await input.click()
    await input.fill(student.studentCode)
    const option = this.page.getByRole('option').filter({ hasText: student.studentCode })
    await option.click()
    await expect(input).toHaveValue(`${student.studentCode} - ${student.fullName}`)
  }

  async selectRoom(room: Room) {
    await chooseOption(this.page, this.form().locator('#roomId'), this.roomLabel(room))
  }

  async fillDates(startDate: string, endDate: string) {
    await this.form().locator('#startDate').fill(startDate)
    await this.form().locator('#endDate').fill(endDate)
  }

  async submit() {
    await this.form().getByRole('button', { name: 'Tạo hợp đồng' }).click()
  }
}
