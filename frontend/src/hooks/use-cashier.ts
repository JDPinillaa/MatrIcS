import { useCallback, useEffect, useRef, useState } from 'react'
import { getPendingCharge, registerCashPayment } from '../api/cashier-api'
import type {
  CobroSummaryDto,
  PagoResponseDto,
  PaymentMethod,
} from '../api/types'
import { isApiError } from '../lib/api-error'
import { createIdempotencyKey } from '../lib/idempotency'
import { classifyPlate } from '../lib/plate'

export type PayOutcome =
  | { ok: true; receipt: PagoResponseDto }
  | { ok: false; error: string }

export type CashierController = {
  charge: CobroSummaryDto | null
  receipt: PagoResponseDto | null
  searchError: string | null
  paymentError: string | null
  isSearching: boolean
  isPaying: boolean
  search: (rawPlate: string) => Promise<string | null>
  pay: (metodo: PaymentMethod) => Promise<PayOutcome>
  reset: () => void
}

function errorMessageOf(error: unknown, fallback: string): string {
  if (isApiError(error) && error.kind !== 'aborted') {
    return error.userMessage
  }
  return fallback
}

/**
 * Owns the cashier state machine: search a pending charge by plate, pay it
 * with a stable idempotency key and expose the resulting receipt.
 *
 * The component layer stays presentational (SRP); all side effects and retry
 * rules live here.
 */
export function useCashier(sedeId: number): CashierController {
  const [charge, setCharge] = useState<CobroSummaryDto | null>(null)
  const [receipt, setReceipt] = useState<PagoResponseDto | null>(null)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [isPaying, setIsPaying] = useState(false)

  const idempotencyKeyRef = useRef<string | null>(null)
  const searchControllerRef = useRef<AbortController | null>(null)

  useEffect(
    () => () => {
      searchControllerRef.current?.abort()
    },
    [],
  )

  const search = useCallback(
    async (rawPlate: string): Promise<string | null> => {
      const classification = classifyPlate(rawPlate)
      if (!classification.valid) {
        setSearchError(classification.error)
        setCharge(null)
        setReceipt(null)
        return classification.error
      }

      searchControllerRef.current?.abort()
      const controller = new AbortController()
      searchControllerRef.current = controller

      setIsSearching(true)
      setSearchError(null)
      setPaymentError(null)
      setCharge(null)
      setReceipt(null)
      idempotencyKeyRef.current = null

      try {
        const found = await getPendingCharge(
          classification.normalized,
          sedeId,
          controller.signal,
        )
        setCharge(found)
        idempotencyKeyRef.current = createIdempotencyKey()
        return null
      } catch (error) {
        if (isApiError(error) && error.kind === 'aborted') {
          return null
        }
        const message = errorMessageOf(
          error,
          'No se pudo consultar el cobro pendiente.',
        )
        setSearchError(message)
        return message
      } finally {
        if (searchControllerRef.current === controller) {
          searchControllerRef.current = null
          setIsSearching(false)
        }
      }
    },
    [sedeId],
  )

  const pay = useCallback(async (metodo: PaymentMethod): Promise<PayOutcome> => {
    if (!charge) {
      return { ok: false, error: 'Primero busca un cobro pendiente por placa.' }
    }

    if (isPaying) {
      return { ok: false, error: 'El pago ya se está procesando.' }
    }

    const idempotencyKey =
      idempotencyKeyRef.current ?? createIdempotencyKey()
    idempotencyKeyRef.current = idempotencyKey

    setIsPaying(true)
    setPaymentError(null)

    try {
      const result = await registerCashPayment({
        cobroId: charge.id,
        llaveIdempotencia: idempotencyKey,
        metodo,
      })

      setReceipt(result)
      setCharge((current) =>
        current
          ? { ...current, estado: 'PAGADO', pagadoEn: result.pagadoEn }
          : current,
      )
      return { ok: true, receipt: result }
    } catch (error) {
      const message = errorMessageOf(error, 'No se pudo registrar el pago.')
      setPaymentError(message)
      return { ok: false, error: message }
    } finally {
      setIsPaying(false)
    }
  }, [charge, isPaying])

  const reset = useCallback(() => {
    searchControllerRef.current?.abort()
    searchControllerRef.current = null
    idempotencyKeyRef.current = null
    setCharge(null)
    setReceipt(null)
    setSearchError(null)
    setPaymentError(null)
    setIsSearching(false)
    setIsPaying(false)
  }, [])

  return {
    charge,
    receipt,
    searchError,
    paymentError,
    isSearching,
    isPaying,
    search,
    pay,
    reset,
  }
}
