import { Badge } from '@/components/ui/badge'
import {
  CONTRACT_STATUS_LABELS,
  INVOICE_STATUS_LABELS,
  ROOM_STATUS_LABELS,
} from '@/lib/constants'
import { cn } from '@/lib/utils'
import type { ContractStatus, InvoiceStatus, RoomStatus } from '@/types'

type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'info'

const toneClasses: Record<Tone, string> = {
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
  warning:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300',
  danger:
    'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300',
  info: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-300',
  neutral:
    'border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300',
}

type StatusBadgeProps =
  | { type: 'room'; status: RoomStatus }
  | { type: 'contract'; status: ContractStatus }
  | { type: 'invoice'; status: InvoiceStatus }

function resolve(props: StatusBadgeProps): { label: string; tone: Tone } {
  switch (props.type) {
    case 'room':
      return {
        label: ROOM_STATUS_LABELS[props.status],
        tone: { AVAILABLE: 'success', FULL: 'warning', MAINTENANCE: 'neutral' }[
          props.status
        ] as Tone,
      }
    case 'contract':
      return {
        label: CONTRACT_STATUS_LABELS[props.status],
        tone: {
          PENDING: 'warning',
          ACTIVE: 'success',
          TERMINATED: 'danger',
          EXPIRED: 'neutral',
        }[props.status] as Tone,
      }
    case 'invoice':
      return {
        label: INVOICE_STATUS_LABELS[props.status],
        tone: { UNPAID: 'warning', PAID: 'success', OVERDUE: 'danger' }[
          props.status
        ] as Tone,
      }
  }
}

export function StatusBadge(props: StatusBadgeProps) {
  const { label, tone } = resolve(props)
  return (
    <Badge variant="outline" className={cn('font-medium', toneClasses[tone])}>
      {label}
    </Badge>
  )
}
