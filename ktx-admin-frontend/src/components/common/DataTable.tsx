import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export interface Column<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
  className?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[] | undefined
  rowKey: (row: T) => string | number
  isLoading?: boolean
  isFetching?: boolean
  isError?: boolean
  onRetry?: () => void
  emptyText?: ReactNode
  page?: number
  totalPages?: number
  totalElements?: number
  onPageChange?: (page: number) => void
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  isLoading,
  isFetching,
  isError,
  onRetry,
  emptyText = 'Không có dữ liệu',
  page = 0,
  totalPages = 1,
  totalElements,
  onPageChange,
}: DataTableProps<T>) {
  return (
    <div
      className="overflow-hidden rounded-lg border bg-card"
      aria-busy={isLoading || isFetching || undefined}
    >
      <Table
        className={cn(
          'transition-opacity',
          isFetching && !isLoading && !isError && 'opacity-60',
        )}
      >
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            {columns.map((column) => (
              <TableHead key={column.key} className={column.className}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index}>
                {columns.map((column) => (
                  <TableCell key={column.key}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : isError ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="h-32">
                <div
                  role="alert"
                  className="flex flex-col items-center justify-center gap-3 text-center whitespace-normal"
                >
                  <div className="flex items-center gap-2 font-medium text-destructive">
                    <TriangleAlert className="size-4" />
                    Không tải được dữ liệu
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Kiểm tra kết nối mạng hoặc thử lại sau ít phút.
                  </p>
                  {onRetry && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onRetry}
                      disabled={isFetching}
                    >
                      <RefreshCw className={cn(isFetching && 'animate-spin')} />
                      Thử lại
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ) : data && data.length > 0 ? (
            data.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((column) => (
                  <TableCell key={column.key} className={column.className}>
                    {column.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={columns.length}
                className="h-32 text-center whitespace-normal text-muted-foreground"
              >
                {emptyText}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {onPageChange && totalPages > 0 && !isError && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-4 py-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {totalElements !== undefined && `${totalElements} bản ghi · `}
            Trang {page + 1} / {Math.max(totalPages, 1)}
          </p>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 0}
              aria-label="Trang trước"
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft />
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= totalPages}
              aria-label="Trang sau"
              onClick={() => onPageChange(page + 1)}
            >
              Sau
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
