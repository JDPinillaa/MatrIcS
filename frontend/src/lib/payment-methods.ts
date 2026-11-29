import type { PaymentMethod } from '../api/types'

export type PaymentMethodOption = {
  id: PaymentMethod
  label: string
  instruction: string
}

/**
 * Métodos que la caja puede registrar. En el MVP no hay integración real:
 * Datáfono y QR Bre-B se comportan igual que Efectivo y solo dejan constancia
 * del método elegido en el pago.
 */
export const PAYMENT_METHODS: readonly PaymentMethodOption[] = [
  {
    id: 'EFECTIVO',
    label: 'Efectivo',
    instruction: 'Cobra en efectivo y luego registra el pago.',
  },
  {
    id: 'DATAFONO',
    label: 'Datáfono',
    instruction: 'Cobra en el datáfono y luego registra el pago.',
  },
  {
    id: 'QR_BRE_B',
    label: 'QR Bre-B',
    instruction: 'Cobra con QR Bre-B y luego registra el pago.',
  },
]

export function getPaymentMethod(
  method: PaymentMethod | null | undefined,
): PaymentMethodOption | null {
  return PAYMENT_METHODS.find((option) => option.id === method) ?? null
}

export function paymentMethodLabel(
  method: PaymentMethod | null | undefined,
): string {
  return getPaymentMethod(method)?.label ?? '—'
}
