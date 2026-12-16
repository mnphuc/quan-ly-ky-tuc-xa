import { request } from '@playwright/test'
import { EMPTY_STATE, expect, test } from '../../fixtures'
import { env } from '../../utils/env'

test.use({ storageState: EMPTY_STATE })

test.describe('Bảo mật & phân quyền API', () => {
  test('[TC_SEC_01] Gọi API khi chưa đăng nhập bị từ chối (401)', async () => {
    const context = await request.newContext({ baseURL: `${env.apiUrl}/` })
    for (const url of ['students', 'rooms', 'contracts', 'invoices', 'auth/me']) {
      const response = await context.get(url)
      expect(response.status(), url).toBe(401)
    }
    await context.dispose()
  })

  test('[TC_SEC_02] Sinh viên không được gọi API quản trị (403)', async ({ api }) => {
    const account = await api.createStudentAccount()
    const context = await request.newContext({
      baseURL: `${env.apiUrl}/`,
      extraHTTPHeaders: { Authorization: `Bearer ${account.token}` },
    })
    const forbidden: Array<[string, string]> = [
      ['GET', 'students'],
      ['POST', 'buildings'],
      ['POST', 'rooms'],
      ['POST', 'contracts'],
      ['POST', 'invoices/generate'],
      ['DELETE', `students/${account.student.id}`],
    ]
    for (const [method, url] of forbidden) {
      const response = await context.fetch(url, { method, data: method === 'GET' || method === 'DELETE' ? undefined : {} })
      expect(response.status(), `${method} ${url}`).toBe(403)
    }
    expect((await context.get('students/me')).status()).toBe(200)
    await context.dispose()
  })

  test('[TC_SEC_03] Sinh viên không xem / thanh toán được hóa đơn của người khác', async ({ api }) => {
    const owner = await api.createStudentAccount()
    const intruder = await api.createStudentAccount()
    const { room } = await api.createHousing()
    const contract = await api.createActiveContract(owner.student.id, room.id)
    const now = new Date()
    const invoice = await api.generateInvoice(contract, {
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      electricityOld: 0,
      electricityNew: 10,
      waterOld: 0,
      waterNew: 1,
    })
    const context = await request.newContext({
      baseURL: `${env.apiUrl}/`,
      extraHTTPHeaders: { Authorization: `Bearer ${intruder.token}` },
    })

    const ownerContext = await request.newContext({
      baseURL: `${env.apiUrl}/`,
      extraHTTPHeaders: { Authorization: `Bearer ${owner.token}` },
    })
    expect((await ownerContext.get(`invoices/${invoice.id}`)).status()).toBe(200)
    expect((await ownerContext.get(`contracts/${contract.id}`)).status()).toBe(200)
    await ownerContext.dispose()

    expect((await context.get(`invoices/${invoice.id}`)).status()).toBe(403)
    expect((await context.post(`invoices/${invoice.id}/pay`)).status()).toBe(403)
    expect((await context.get(`contracts/${contract.id}`)).status()).toBe(403)
    const list = await (await context.get('invoices', { params: { studentId: owner.student.id } })).json()
    expect(list.data.content).toHaveLength(0)
    await context.dispose()
  })

  test('[TC_SEC_04] Token không hợp lệ bị từ chối (401)', async () => {
    const context = await request.newContext({
      baseURL: `${env.apiUrl}/`,
      extraHTTPHeaders: { Authorization: 'Bearer token.gia.mao' },
    })
    expect((await context.get('auth/me')).status()).toBe(401)
    await context.dispose()
  })
})
