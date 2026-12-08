import { request, type APIRequestContext, type APIResponse } from '@playwright/test'
import { buildingData, isoDate, registerData, roomData, studentData } from './data'
import { env } from './env'
import type {
  ApiResponse,
  AuthResponse,
  Building,
  BuildingRequest,
  Contract,
  ContractRequest,
  Invoice,
  PageResponse,
  RegisterRequest,
  Room,
  RoomRequest,
  Student,
  StudentRequest,
  User,
  UtilityReadingRequest,
} from './types'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
    method: string,
    url: string,
  ) {
    super(`${method} ${url} -> ${status}: ${JSON.stringify(body)}`)
  }
}

async function parse<T>(response: APIResponse, method: string, url: string): Promise<T> {
  const text = await response.text()
  const body = text ? JSON.parse(text) : null
  if (!response.ok()) throw new ApiError(response.status(), body, method, url)
  return (body as ApiResponse<T>).data
}

export async function login(username: string, password: string): Promise<AuthResponse> {
  const context = await request.newContext({ baseURL: `${env.apiUrl}/` })
  try {
    const response = await context.post('auth/login', { data: { username, password } })
    return await parse<AuthResponse>(response, 'POST', 'auth/login')
  } finally {
    await context.dispose()
  }
}

export async function register(payload: RegisterRequest): Promise<User> {
  const context = await request.newContext({ baseURL: `${env.apiUrl}/` })
  try {
    const response = await context.post('auth/register', { data: payload })
    return await parse<User>(response, 'POST', 'auth/register')
  } finally {
    await context.dispose()
  }
}

export interface StudentAccount {
  username: string
  password: string
  token: string
  user: User
  student: Student
}

export class KtxApi {
  private readonly created = {
    students: new Set<number>(),
    buildings: new Set<number>(),
    rooms: new Set<number>(),
    contracts: new Set<number>(),
  }

  private constructor(private readonly context: APIRequestContext) {}

  static async create(token: string) {
    const context = await request.newContext({
      baseURL: `${env.apiUrl}/`,
      extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    })
    return new KtxApi(context)
  }

  static async asAdmin() {
    const auth = await login(env.adminUsername, env.adminPassword)
    return KtxApi.create(auth.accessToken)
  }

  async get<T>(url: string, params?: Record<string, string | number | boolean>) {
    return parse<T>(await this.context.get(url, { params }), 'GET', url)
  }

  async post<T>(url: string, data?: unknown) {
    return parse<T>(await this.context.post(url, { data }), 'POST', url)
  }

  async put<T>(url: string, data?: unknown) {
    return parse<T>(await this.context.put(url, { data }), 'PUT', url)
  }

  async delete<T>(url: string) {
    return parse<T>(await this.context.delete(url), 'DELETE', url)
  }

  async createStudent(overrides: Partial<StudentRequest> = {}) {
    const student = await this.post<Student>('students', studentData(overrides))
    this.created.students.add(student.id)
    return student
  }

  async findStudentByCode(code: string) {
    const page = await this.get<PageResponse<Student>>('students', { keyword: code, size: 20 })
    return page.content.find((student) => student.studentCode === code) ?? null
  }

  trackStudent(id: number) {
    this.created.students.add(id)
  }

  async createBuilding(overrides: Partial<BuildingRequest> = {}) {
    const building = await this.post<Building>('buildings', buildingData(overrides))
    this.created.buildings.add(building.id)
    return building
  }

  trackBuilding(id: number) {
    this.created.buildings.add(id)
  }

  async createRoom(buildingId: number, overrides: Partial<RoomRequest> = {}) {
    const room = await this.post<Room>('rooms', roomData(buildingId, overrides))
    this.created.rooms.add(room.id)
    return room
  }

  trackRoom(id: number) {
    this.created.rooms.add(id)
  }

  async getRoom(id: number) {
    return this.get<Room>(`rooms/${id}`)
  }

  async updateRoom(id: number, payload: RoomRequest) {
    return this.put<Room>(`rooms/${id}`, payload)
  }

  async createHousing(
    building: Partial<BuildingRequest> = {},
    room: Partial<RoomRequest> = {},
  ) {
    const createdBuilding = await this.createBuilding(building)
    const createdRoom = await this.createRoom(createdBuilding.id, room)
    return { building: createdBuilding, room: createdRoom }
  }

  async createContract(payload: Partial<ContractRequest> & Pick<ContractRequest, 'studentId' | 'roomId'>) {
    const contract = await this.post<Contract>('contracts', {
      startDate: isoDate(0),
      endDate: isoDate(180),
      deposit: 1000000,
      ...payload,
    })
    this.created.contracts.add(contract.id)
    return contract
  }

  trackContract(id: number) {
    this.created.contracts.add(id)
  }

  async listContracts(params: Record<string, string | number> = {}) {
    return this.get<PageResponse<Contract>>('contracts', { size: 100, ...params })
  }

  async approveContract(id: number) {
    return this.put<Contract>(`contracts/${id}/approve`)
  }

  async terminateContract(id: number) {
    return this.put<Contract>(`contracts/${id}/terminate`)
  }

  async createActiveContract(studentId: number, roomId: number) {
    const contract = await this.createContract({ studentId, roomId })
    return this.approveContract(contract.id)
  }

  async uploadSignedDocument(id: number, file: { name: string; mimeType: string; buffer: Buffer }) {
    const url = `contracts/${id}/signed-document`
    return parse<Contract>(await this.context.post(url, { multipart: { file } }), 'POST', url)
  }

  async saveReading(payload: UtilityReadingRequest) {
    return this.post('utility-readings', payload)
  }

  async generateInvoice(
    contract: Pick<Contract, 'id' | 'roomId'>,
    reading: Omit<UtilityReadingRequest, 'roomId'>,
  ) {
    await this.saveReading({ ...reading, roomId: contract.roomId })
    return this.post<Invoice>('invoices/generate', {
      contractId: contract.id,
      month: reading.month,
      year: reading.year,
    })
  }

  async listInvoices(params: Record<string, string | number> = {}) {
    return this.get<PageResponse<Invoice>>('invoices', { size: 100, ...params })
  }

  async payInvoice(id: number) {
    return this.post<Invoice>(`invoices/${id}/pay`)
  }

  async createStudentAccount(overrides: Partial<RegisterRequest> = {}): Promise<StudentAccount> {
    const payload = registerData(overrides)
    await register(payload)
    const auth = await login(payload.username, payload.password)
    const student = await this.findStudentByCode(payload.studentCode)
    if (!student) throw new Error(`Không tìm thấy hồ sơ sinh viên ${payload.studentCode}`)
    this.created.students.add(student.id)
    return {
      username: payload.username,
      password: payload.password,
      token: auth.accessToken,
      user: auth.user,
      student,
    }
  }

  async findBuildingByCode(code: string) {
    const page = await this.get<PageResponse<Building>>('buildings', { size: 100 })
    return page.content.find((building) => building.code === code) ?? null
  }

  async listRooms(params: Record<string, string | number> = {}) {
    return this.get<PageResponse<Room>>('rooms', { size: 100, ...params })
  }

  async cleanup() {
    for (const buildingId of this.created.buildings) {
      const rooms = await this.listRooms({ buildingId }).catch(() => null)
      for (const room of rooms?.content ?? []) this.created.rooms.add(room.id)
    }
    for (const roomId of this.created.rooms) {
      const contracts = await this.listContracts({ roomId }).catch(() => null)
      for (const contract of contracts?.content ?? []) {
        if (contract.status === 'PENDING' || contract.status === 'ACTIVE') {
          this.created.contracts.add(contract.id)
        }
      }
    }
    for (const id of this.created.contracts) {
      await this.terminateContract(id).catch(() => undefined)
    }
    for (const id of this.created.rooms) {
      await this.delete(`rooms/${id}`).catch(() => undefined)
    }
    for (const id of this.created.buildings) {
      await this.delete(`buildings/${id}`).catch(() => undefined)
    }
    for (const id of this.created.students) {
      await this.delete(`students/${id}`).catch(() => undefined)
    }
    this.created.contracts.clear()
    this.created.rooms.clear()
    this.created.buildings.clear()
    this.created.students.clear()
  }

  async dispose() {
    await this.context.dispose()
  }
}
