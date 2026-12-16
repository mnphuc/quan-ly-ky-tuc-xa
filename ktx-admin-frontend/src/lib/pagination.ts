import type { PageResponse } from '@/types'
import { MAX_PAGE_SIZE } from './constants'

export async function fetchAllPages<T>(
  fetchPage: (page: number, size: number) => Promise<PageResponse<T>>,
) {
  const first = await fetchPage(0, MAX_PAGE_SIZE)
  const rest = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, index) =>
      fetchPage(index + 1, MAX_PAGE_SIZE),
    ),
  )
  return [first, ...rest].flatMap((page) => page.content)
}
