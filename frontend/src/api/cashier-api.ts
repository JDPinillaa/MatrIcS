import { apiClient } from '../lib/api-client'
import type {
  CobroSummaryDto,
  PagoResponseDto,
  RegistrarPagoRequest,
} from './types'

/** HU-06: consulta el cobro PENDIENTE del día operativo actual por placa. */
export function getPendingCharge(
  placa: string,
  sedeId: number,
  signal?: AbortSignal,
): Promise<CobroSummaryDto> {
  return apiClient.get<CobroSummaryDto>('/cobros/pendiente', {
    query: { placa, sedeId },
    signal,
  })
}

/** HU-06: registra el pago en efectivo de forma idempotente. */
export function registerCashPayment(
  payload: RegistrarPagoRequest,
): Promise<PagoResponseDto> {
  return apiClient.post<PagoResponseDto>('/pagos', payload)
}
