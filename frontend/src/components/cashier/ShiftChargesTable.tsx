import type { CobroSummaryDto } from '../../api/types'
import { formatCurrency, formatTime } from '../../lib/format'
import { paymentMethodLabel } from '../../lib/payment-methods'
import { Card } from '../ui/Card'
import { ChargeStatusBadge } from './charge-status-badge'

const VEHICLE_LABEL: Record<CobroSummaryDto['tipoVehiculo'], string> = {
  CARRO: 'Carro',
  MOTO: 'Moto',
}

type ShiftChargesTableProps = {
  charges: CobroSummaryDto[]
  totalPaid: number
  isLoading: boolean
  error: string | null
  onSelectPendingPlate?: (placa: string) => void
}

/**
 * Tabla "Cobros del turno" del mockup. Muestra los cobros del día operativo
 * actual y el total efectivamente cobrado.
 */
export function ShiftChargesTable({
  charges,
  totalPaid,
  isLoading,
  error,
  onSelectPendingPlate,
}: ShiftChargesTableProps) {
  return (
    <Card aria-label="Cobros del turno" className="overflow-hidden p-0">
      <div className="flex flex-wrap items-baseline justify-between gap-3 p-5">
        <h2 className="text-base font-semibold text-ink">Cobros del turno</h2>
        <p className="text-sm text-ink-muted">
          Total cobrado{' '}
          <span className="ml-1 text-base font-semibold text-ink">
            {formatCurrency(totalPaid)}
          </span>
        </p>
      </div>

      {error ? (
        <p
          role="alert"
          className="mx-5 mb-5 rounded-control border border-feedback-error-line bg-feedback-error-soft px-3 py-2 text-sm font-medium text-feedback-error"
        >
          {error}
        </p>
      ) : null}

      {isLoading && charges.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-ink-muted">
          Cargando cobros del turno…
        </p>
      ) : charges.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-ink-muted">
          No hay cobros registrados en el turno.
        </p>
      ) : (
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-surface-muted text-xs font-semibold tracking-[0.6px] text-ink-muted uppercase">
                <th scope="col" className="px-5 py-3 font-semibold">
                  Hora
                </th>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Placa
                </th>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Tipo
                </th>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Total
                </th>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Método
                </th>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody>
              {charges.map((charge) => {
                const selectable =
                  charge.estado === 'PENDIENTE' && Boolean(onSelectPendingPlate)
                return (
                  <tr
                    key={charge.id}
                    onClick={
                      selectable
                        ? () => onSelectPendingPlate?.(charge.placa)
                        : undefined
                    }
                    className={
                      selectable
                        ? 'cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-surface-muted'
                        : 'border-b border-line last:border-0'
                    }
                  >
                  <td className="px-5 py-3.5 text-ink">
                    {formatTime(charge.pagadoEn ?? charge.generadoEn)}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-ink">
                    {charge.placa}
                  </td>
                  <td className="px-5 py-3.5 text-ink-muted">
                    {VEHICLE_LABEL[charge.tipoVehiculo]}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-ink">
                    {formatCurrency(charge.valorAplicado)}
                  </td>
                  <td className="px-5 py-3.5">
                    {charge.metodoPago ? (
                      <span className="inline-flex whitespace-nowrap rounded-full bg-surface-sunken px-3 py-1 text-xs font-semibold text-ink-muted">
                        {paymentMethodLabel(charge.metodoPago)}
                      </span>
                    ) : (
                      <span className="text-ink-subtle">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <ChargeStatusBadge estado={charge.estado} compact />
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
