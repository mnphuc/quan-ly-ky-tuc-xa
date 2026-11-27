import { apiClient, unwrap } from './client'
import { toPage } from './list'
import type { PageParams, PageResponse, Room, RoomRequest } from '@/types'

export const roomsApi = {
  list: async (params?: PageParams) =>
    toPage(
      await unwrap<PageResponse<Room> | Room[]>(
        apiClient.get('/rooms', { params }),
      ),
    ),
  available: async () =>
    toPage(
      await unwrap<PageResponse<Room> | Room[]>(
        apiClient.get('/rooms/available'),
      ),
    ).content,
  get: (id: number) => unwrap<Room>(apiClient.get(`/rooms/${id}`)),
  create: (payload: RoomRequest) =>
    unwrap<Room>(apiClient.post('/rooms', payload)),
  update: (id: number, payload: RoomRequest) =>
    unwrap<Room>(apiClient.put(`/rooms/${id}`, payload)),
  remove: (id: number) => unwrap<null>(apiClient.delete(`/rooms/${id}`)),
}
