import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-center gap-3 rounded-lg border p-6 text-sm"
    >
      <span className="text-destructive">{message}</span>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw />
        Thử lại
      </Button>
    </div>
  )
}
