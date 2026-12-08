import { useQuery } from '@tanstack/react-query'
import { isNotFoundError } from '@/api/client'
import { studentsApi } from '@/api/students'

export function useMyStudent(enabled = true) {
  return useQuery({
    queryKey: ['students', 'me'],
    queryFn: () => studentsApi.me(),
    retry: (failureCount, error) => !isNotFoundError(error) && failureCount < 2,
    enabled,
  })
}
