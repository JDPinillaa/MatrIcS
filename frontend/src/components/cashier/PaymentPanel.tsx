import { useState } from 'react'
import type { CobroSummaryDto, PaymentMethod } from '../../api/types'
import { cx } from '../../lib/cx'
import { formatCurrency } from '../../lib/format'
import { PAYMENT_METHODS } from '../../lib/payment-methods'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { CurrencyField } from '../ui/CurrencyField'

type PaymentPanelProps = {
  charge: CobroSummaryDto | null
  isPaying: boolean
  error: string | null
  onPay: (metodo: PaymentMethod) => void
}

/**
 * Panel derecho del mockup: selección de método y acción de pago.
 *
 * En efectivo se captura el monto recibido y se calcula la devuelta contra el
 * cobro pendiente. Datáfono y QR Bre-B solo muestran la información del cobro:
 * no hay integración real con pasarela en el MVP.
 */
export function PaymentPanel({
  charge,
  isPaying,
  error,
  onPay,
}: PaymentPanelProps) {
  const [selectedMethod, setSelectedMethod] =
    useState<PaymentMethod>('EFECTIVO')
  const [cashReceived, setCashReceived] = useState(0)

  const total = charge?.valorAplicado ?? 0
  const isCash = selectedMethod === 'EFECTIVO'
  const isCashInsufficient =
    isCash && charge !== null && cashReceived < total
  const change = Math.max(0, cashReceived - total)
  const canPay = Boolean(charge) && !isPaying && !isCashInsufficient

  const methodInfo =
    selectedMethod === 'DATAFONO'
      ? `Cobra ${formatCurrency(total)} en el datáfono y verifica el comprobante antes de registrar el pago.`
      : `Solicita ${formatCurrency(total)} por QR Bre-B y confirma la transacción antes de registrar el pago.`

  return (
    <Card aria-label="Registrar pago" className="flex min-h-[320px] flex-col">
      <h2 className="text-base font-semibold text-ink">Registrar pago</h2>

      <div
        role="group"
        aria-label="Método de pago"
        className="mt-4 grid grid-cols-3 gap-1 rounded-control border border-line bg-surface-muted p-1"
      >
        {PAYMENT_METHODS.map((method) => {
          const isSelected = method.id === selectedMethod

          return (
            <button
              key={method.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedMethod(method.id)}
              className={cx(
                'rounded-[6px] border px-2 py-2 text-sm whitespace-nowrap transition-colors',
                isSelected
                  ? 'border-line-strong bg-surface font-semibold text-ink shadow-sm'
                  : 'border-transparent bg-transparent text-ink-muted hover:bg-surface/60',
              )}
            >
              {method.label}
            </button>
          )
        })}
      </div>

      {!charge ? (
        <p className="mt-6 text-sm text-ink-muted">
          Busca una placa para ver el monto y habilitar el pago.
        </p>
      ) : isCash ? (
        <div className="mt-5 space-y-3">
          <CurrencyField
            label="Efectivo recibido"
            labelVisible
            value={cashReceived}
            onChange={setCashReceived}
            disabled={isPaying}
            inputClassName="h-12"
          />

          {cashReceived <= 0 ? (
            <p className="text-sm text-ink-muted">
              Ingresa el efectivo recibido para calcular el cambio.
            </p>
          ) : isCashInsufficient ? (
            <p role="status" className="text-sm font-medium text-feedback-error">
              Faltan {formatCurrency(total - cashReceived)} para cubrir el
              cobro.
            </p>
          ) : (
            <div className="flex items-baseline justify-between gap-4 rounded-control bg-surface-muted px-3 py-2">
              <span className="text-sm text-ink-muted">Cambio</span>
              <span className="text-lg font-semibold text-ink">
                {formatCurrency(change)}
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5 rounded-control border border-line bg-surface-muted px-3 py-3">
          <p className="text-sm text-ink">{methodInfo}</p>
          <p className="mt-1 text-xs text-ink-muted">
            El método se guarda en el comprobante; no hay integración automática.
          </p>
        </div>
      )}

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-control border border-feedback-error-line bg-feedback-error-soft px-3 py-2 text-sm font-medium text-feedback-error"
        >
          {error}
        </p>
      ) : null}

      <Button
        className="mt-auto w-full"
        disabled={!canPay}
        onClick={() => onPay(selectedMethod)}
      >
        {isPaying ? 'Registrando pago…' : 'Registrar pago'}
      </Button>
    </Card>
  )
}
