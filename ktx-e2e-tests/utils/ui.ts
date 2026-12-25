import { expect, type Locator, type Page } from '@playwright/test'

export function toast(page: Page, text: string | RegExp) {
  return page.locator('[data-sonner-toast]').filter({ hasText: text })
}

export async function expectToast(page: Page, text: string | RegExp) {
  await expect(toast(page, text).first()).toBeVisible()
}

export function dialog(page: Page, title?: string | RegExp) {
  const dialogs = page.getByRole('dialog')
  return title ? dialogs.filter({ has: page.getByRole('heading', { name: title }) }) : dialogs
}

export async function chooseOption(page: Page, trigger: Locator, option: string | RegExp) {
  await trigger.click()
  await page.getByRole('option', { name: option, exact: typeof option === 'string' }).click()
}

export function fieldError(scope: Page | Locator, text: string | RegExp) {
  return scope.locator('[data-slot="field-error"]').filter({ hasText: text })
}

export function tableRow(page: Page, text: string | RegExp) {
  return page.locator('tbody tr').filter({ hasText: text })
}

export async function waitForTable(page: Page) {
  await expect(page.locator('tbody').first()).toBeVisible()
  await expect(page.locator('tbody [data-slot="skeleton"]')).toHaveCount(0)
}

export async function findRowAcrossPages(page: Page, text: string | RegExp) {
  await waitForTable(page)
  for (let i = 0; i < 50; i += 1) {
    const row = tableRow(page, text)
    if ((await row.count()) > 0) return row.first()
    const next = page.getByRole('button', { name: 'Sau' })
    if (!(await next.isVisible()) || (await next.isDisabled())) break
    await next.click()
    await waitForTable(page)
  }
  throw new Error(`Không tìm thấy dòng chứa "${text}" trong bảng`)
}

export async function rowAction(page: Page, row: Locator, action: string) {
  await row.getByRole('button', { name: 'Thao tác' }).click()
  await page.getByRole('menuitem', { name: action }).click()
}

export function rowActionItems(page: Page) {
  return page.getByRole('menuitem')
}

export async function confirm(page: Page, title: string, button: string) {
  const confirmDialog = dialog(page, title)
  await expect(confirmDialog).toBeVisible()
  await confirmDialog.getByRole('button', { name: button, exact: true }).click()
  await expect(confirmDialog).toBeHidden()
}
