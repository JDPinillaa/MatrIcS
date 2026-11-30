import type { PagoResponseDto } from '../../api/types'
import {
  formatCurrency,
  formatDateTime,
  formatPassCutoff,
} from '../../lib/format'
import { paymentMethodLabel } from '../../lib/payment-methods'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

type PaymentReceiptCardProps = {
  receipt: PagoResponseDto
  onReset: () => void
}

/**
 * Comprobante compacto que reemplaza al panel de pago cuando la transacción
 * ya quedó registrada. Se mantiene en la columna derecha del mockup.
 */
export function PaymentReceiptCard({
  receipt,
  onReset,
}: PaymentReceiptCardProps) {
  const rows = [
    { label: 'Monto', value: formatCurrency(receipt.monto), strong: true },
    { label: 'Método', value: paymentMethodLabel(receipt.metodo) },
    { label: 'Comprobante', value: `#${receipt.pagoId}` },
    { label: 'Fecha y hora', value: formatDateTime(receipt.pagadoEn) },
    {
      label: 'Pase vigente hasta',
      value: formatPassCutoff(receipt.paseVigenteHasta),
      strong: true,
    },
  ]

  return (
    <Card
      aria-label="Comprobante de pago"
      className="flex min-h-[320px] flex-col"
    >
      <p className="text-xs font-semibold tracking-[0.6px] text-ink-muted uppercase">
        Caja · {paymentMethodLabel(receipt.metodo)}
      </p>
      <h2 className="mt-1 text-xl font-semibold text-ink">
        {receipt.idempotenteReutilizado
          ? 'Pago ya registrado'
          : 'Pago registrado'}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        {receipt.idempotenteReutilizado
          ? 'La operación ya había sido procesada. Se devolvió el pago existente sin duplicar dinero.'
          : 'El cobro quedó PAGADO y el vehículo tiene un pase vigente para el resto del día operativo.'}
      </p>

      <dl className="mt-5 space-y-3 text-sm">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-4"
          >
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className={row.strong ? 'font-semibold text-ink' : 'text-ink'}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <Button variant="secondary" className="mt-auto w-full" onClick={onReset}>
        Nuevo cobro
      </Button>
    </Card>
  )
}
