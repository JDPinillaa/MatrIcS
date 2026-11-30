import type { CobroSummaryDto } from '../../api/types'
import { cx } from '../../lib/cx'

type ChargeStatus = CobroSummaryDto['estado']

const STATUS_META: Record<
  ChargeStatus,
  { label: string; icon: string; tone: string }
> = {
  PENDIENTE: {
    label: 'Pendiente',
    icon: '/icons/clock-pending.svg',
    tone: 'bg-feedback-alert-soft text-feedback-alert',
  },
  PAGADO: {
    label: 'Pagado',
    icon: '/icons/check-circle.svg',
    tone: 'bg-barrier-open-soft text-barrier-open',
  },
  ANULADO: {
    label: 'Anulado',
    icon: '/icons/x-circle.svg',
    tone: 'bg-surface-sunken text-ink-muted',
  },
  EXENTO: {
    label: 'Exento',
    icon: '/icons/info-open.svg',
    tone: 'bg-brand-100 text-brand-700',
  },
}

type ChargeStatusBadgeProps = {
  estado: ChargeStatus
  compact?: boolean
}

export function ChargeStatusBadge({
  estado,
  compact = false,
}: ChargeStatusBadgeProps) {
  const meta = STATUS_META[estado]

  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap',
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
        meta.tone,
      )}
    >
      <img
        src={meta.icon}
        alt=""
        aria-hidden="true"
        className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'}
      />
      {meta.label}
    </span>
  )
}
