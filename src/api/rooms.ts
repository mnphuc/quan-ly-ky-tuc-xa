import { apiClient, unwrap } from './client'
import type {
  AvailableRoomParams,
  PageResponse,
  Room,
  RoomListParams,
  RoomRequest,
} from '@/types'

export const roomsApi = {
  list: (params?: RoomListParams) =>
    unwrap<PageResponse<Room>>(apiClient.get('/rooms', { params })),
  available: (params?: AvailableRoomParams) =>
    unwrap<Room[]>(apiClient.get('/rooms/available', { params })),
  get: (id: number) => unwrap<Room>(apiClient.get(`/rooms/${id}`)),
  create: (payload: RoomRequest) =>
    unwrap<Room>(apiClient.post('/rooms', payload)),
  update: (id: number, payload: RoomRequest) =>
    unwrap<Room>(apiClient.put(`/rooms/${id}`, payload)),
  remove: (id: number) => unwrap<null>(apiClient.delete(`/rooms/${id}`)),
}
