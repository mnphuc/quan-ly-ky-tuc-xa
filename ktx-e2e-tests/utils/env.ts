import fs from 'node:fs'
import path from 'node:path'

function loadDotEnv() {
  const file = path.resolve(import.meta.dirname, '..', '.env')
  if (!fs.existsSync(file)) return
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line)
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, '')
    }
  }
}

function readDevState() {
  const file = path.resolve(import.meta.dirname, '..', '..', '.dev', 'state.bat')
  const state: Record<string, string> = {}
  if (!fs.existsSync(file)) return state
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /set\s+"([A-Z_]+)=([^"]*)"/i.exec(line)
    if (match && match[2]) state[match[1].toUpperCase()] = match[2]
  }
  return state
}

loadDotEnv()
const devState = readDevState()

export const env = {
  adminUrl:
    process.env.ADMIN_URL ??
    `http://localhost:${devState.ADMIN_PORT ?? '5173'}`,
  studentUrl:
    process.env.STUDENT_URL ??
    `http://localhost:${devState.STUDENT_PORT ?? '5174'}`,
  apiUrl:
    process.env.API_URL ??
    `http://localhost:${devState.GW_PORT ?? '8080'}/api`,
  adminUsername: process.env.ADMIN_USERNAME ?? 'admin',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'admin123',
}
