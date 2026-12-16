import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export function PageFallback({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-center justify-center gap-2 text-sm text-muted-foreground',
        fullScreen ? 'min-h-svh' : 'min-h-64',
      )}
    >
      <Loader2 className="size-4 animate-spin" />
      Đang tải trang...
    </div>
  )
}
