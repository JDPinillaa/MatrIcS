import type { CobroSummaryDto } from '../../api/types'
import { formatCurrency, formatElapsed, formatTime } from '../../lib/format'
import { Card } from '../ui/Card'
import { ChargeStatusBadge } from './charge-status-badge'

const VEHICLE_LABEL: Record<CobroSummaryDto['tipoVehiculo'], string> = {
  CARRO: 'Carro',
  MOTO: 'Moto',
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()
}

type ChargeSummaryCardProps = {
  charge: CobroSummaryDto | null
}

/**
 * Resumen del cobro seleccionado: placa, permanencia, franja, tarifa y total.
 * Sin cobro muestra un estado vacío que invita a buscar una placa.
 */
export function ChargeSummaryCard({ charge }: ChargeSummaryCardProps) {
  if (!charge) {
    return (
      <Card
        aria-label="Cobro pendiente"
        className="flex min-h-[320px] flex-col"
      >
        <h2 className="text-base font-semibold text-ink">Cobro pendiente</h2>
        <div className="flex flex-1 items-center justify-center py-10 text-center">
          <p className="max-w-xs text-sm text-ink-muted">
            Busca una placa para consultar el cobro pendiente del día
            operativo.
          </p>
        </div>
      </Card>
    )
  }

  const isPaid = charge.estado === 'PAGADO'
  const title = isPaid
    ? 'Cobro pagado'
    : charge.estado === 'PENDIENTE'
      ? 'Cobro pendiente'
      : 'Detalle del cobro'
  const totalLabel = isPaid
    ? 'Total pagado'
    : charge.estado === 'PENDIENTE'
      ? 'Total a pagar'
      : 'Total'

  return (
    <Card
      aria-label={isPaid ? 'Cobro pagado' : 'Cobro pendiente'}
      className="flex flex-col"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        <ChargeStatusBadge estado={charge.estado} />
      </div>

      <p className="mt-4 text-4xl font-semibold tracking-tight text-ink">
        {charge.placa}
      </p>
      <p className="mt-1 text-sm text-ink-muted">
        {VEHICLE_LABEL[charge.tipoVehiculo]} · Ingreso{' '}
        {formatTime(charge.generadoEn)}
      </p>

      <dl className="mt-6 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-ink-muted">Permanencia</dt>
          <dd className="font-medium text-ink">
            {formatElapsed(charge.generadoEn, charge.pagadoEn)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-ink-muted">Franja aplicada</dt>
          <dd>
            <span className="rounded-full bg-surface-sunken px-3 py-1 text-xs font-semibold text-ink">
              {capitalize(charge.franjaAplicada)}
            </span>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-ink-muted">
            Tarifa {charge.franjaAplicada.toLowerCase()}
          </dt>
          <dd className="font-medium text-ink">
            {formatCurrency(charge.valorAplicado)}
          </dd>
        </div>
      </dl>

      <div className="mt-5 border-t border-line pt-4 text-right">
        <p className="text-xs font-semibold tracking-[0.6px] text-ink-muted uppercase">
          {totalLabel}
        </p>
        <p className="mt-1 text-3xl font-semibold tracking-tight text-ink">
          {formatCurrency(charge.valorAplicado)}
        </p>
      </div>
    </Card>
  )
}
