import { test as base } from '@playwright/test'
import { KtxApi, login, type StudentAccount } from '../utils/api'
import { env } from '../utils/env'
import type { AuthResponse, User } from '../utils/types'

export const TOKEN_KEY = 'ktx_token'
export const USER_KEY = 'ktx_user'

export const EMPTY_STATE = { cookies: [], origins: [] }

export function authState(origin: string, token: string, user: User) {
  return {
    cookies: [],
    origins: [
      {
        origin,
        localStorage: [
          { name: TOKEN_KEY, value: token },
          { name: USER_KEY, value: JSON.stringify(user) },
        ],
      },
    ],
  }
}

type WorkerFixtures = {
  adminAuth: AuthResponse
}

type TestFixtures = {
  api: KtxApi
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  adminAuth: [
    async ({}, use) => {
      await use(await login(env.adminUsername, env.adminPassword))
    },
    { scope: 'worker' },
  ],
  api: async ({ adminAuth }, use) => {
    const api = await KtxApi.create(adminAuth.accessToken)
    await use(api)
    await api.cleanup()
    await api.dispose()
  },
})

export const adminTest = test.extend({
  storageState: async ({ adminAuth }, use) => {
    await use(authState(env.adminUrl, adminAuth.accessToken, adminAuth.user))
  },
})

export const studentTest = test.extend<{ studentAccount: StudentAccount }>({
  studentAccount: async ({ api }, use) => {
    await use(await api.createStudentAccount())
  },
  storageState: async ({ studentAccount }, use) => {
    await use(authState(env.studentUrl, studentAccount.token, studentAccount.user))
  },
})

export { expect } from '@playwright/test'
