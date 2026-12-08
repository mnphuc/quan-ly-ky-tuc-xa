import { apiClient, unwrap } from './client'
import type { Building, BuildingRequest, PageParams, PageResponse } from '@/types'

export const buildingsApi = {
  list: (params?: PageParams) =>
    unwrap<PageResponse<Building>>(apiClient.get('/buildings', { params })),
  get: (id: number) => unwrap<Building>(apiClient.get(`/buildings/${id}`)),
  create: (payload: BuildingRequest) =>
    unwrap<Building>(apiClient.post('/buildings', payload)),
  update: (id: number, payload: BuildingRequest) =>
    unwrap<Building>(apiClient.put(`/buildings/${id}`, payload)),
  remove: (id: number) => unwrap<null>(apiClient.delete(`/buildings/${id}`)),
}
