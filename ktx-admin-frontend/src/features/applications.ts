import { useQuery } from '@tanstack/react-query'
import { apiClient, unwrap } from '@/api/client'
import type { PageResponse } from '@/types'

export const applicationsPath = '/contracts/applications'
export const states = {
  WAITING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã rút',
}
export interface Application {
  id: number
  studentCode: string
  studentName: string
  sourceId: number | null
  sourceLabel: string | null
  roomLabel: string
  monthlyFee: number
  startDate: string
  endDate: string
  reason: string
  decision: string | null
  status: keyof typeof states
  createdAt: string
  contractId: number | null
}
export function useApplications(page: number, status?: string) {
  return useQuery({
    queryKey: ['applications', page, status],
    queryFn: () =>
      unwrap<PageResponse<Application>>(
        apiClient.get(applicationsPath, { params: { page, status } }),
      ),
    refetchInterval: 30000,
  })
}
