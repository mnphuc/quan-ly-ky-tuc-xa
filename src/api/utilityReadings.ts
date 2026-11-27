import { apiClient, unwrap } from './client'
import type { UtilityReading, UtilityReadingRequest } from '@/types'

export const utilityReadingsApi = {
  save: (payload: UtilityReadingRequest) =>
    unwrap<UtilityReading>(apiClient.post('/utility-readings', payload)),
  listByRoom: (roomId: number) =>
    unwrap<UtilityReading[]>(
      apiClient.get('/utility-readings', { params: { roomId } }),
    ),
  getByPeriod: (roomId: number, month: number, year: number) =>
    unwrap<UtilityReading>(
      apiClient.get('/utility-readings/period', {
        params: { roomId, month, year },
      }),
    ),
}
