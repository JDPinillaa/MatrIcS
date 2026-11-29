import { useCallback, useEffect, useState } from 'react'
import { listCharges } from '../api/queries-api'
import type { CobroSummaryDto } from '../api/types'
import { isApiError } from '../lib/api-error'
import { currentOperationalDay } from '../lib/operational-day'

export type ShiftChargesState = {
  charges: CobroSummaryDto[]
  totalPaid: number
  isLoading: boolean
  error: string | null
  refresh: () => void
}

function chargeInstant(charge: CobroSummaryDto): number {
  return new Date(charge.pagadoEn ?? charge.generadoEn).getTime()
}

/**
 * Carga los cobros del día operativo actual para la tabla "Cobros del turno".
 * La vista solo presenta; el filtrado, orden y total viven aquí (SRP).
 */
export function useShiftCharges(sedeId: number): ShiftChargesState {
  const [charges, setCharges] = useState<CobroSummaryDto[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    listCharges(
      { fechaDiaOperativo: currentOperationalDay() },
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) {
          return
        }
        setCharges(
          result
            .filter((charge) => charge.sedeId === sedeId)
            .sort((a, b) => chargeInstant(b) - chargeInstant(a)),
        )
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return
        }
        if (isApiError(cause) && cause.kind === 'aborted') {
          return
        }
        setError(
          isApiError(cause)
            ? cause.userMessage
            : 'No se pudieron cargar los cobros del turno.',
        )
        setCharges([])
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [sedeId, refreshToken])

  const refresh = useCallback(() => {
    // La recarga nace de un evento (pago registrado), no del render.
    setIsLoading(true)
    setError(null)
    setRefreshToken((token) => token + 1)
  }, [])

  const totalPaid = charges
    .filter((charge) => charge.estado === 'PAGADO')
    .reduce((sum, charge) => sum + charge.valorAplicado, 0)

  return { charges, totalPaid, isLoading, error, refresh }
}
