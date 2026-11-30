import { apiClient } from '../lib/api-client'
import type { ResultadoReconocimientoPlaca } from './types'

/**
 * El OCR en CPU puede tardar varios segundos (más en la primera lectura),
 * así que esta llamada espera más que el resto de la API.
 */
export const LPR_TIMEOUT_MS = 30_000

/**
 * Envía una imagen (.jpg/.png) al motor LPR del backend y devuelve la placa
 * detectada con su nivel de confianza (HU-09).
 */
export function recognizePlate(
  image: Blob,
  fileName = 'captura.jpg',
  signal?: AbortSignal,
): Promise<ResultadoReconocimientoPlaca> {
  const form = new FormData()
  form.append('imagen', image, fileName)
  return apiClient.post<ResultadoReconocimientoPlaca>('/lpr/reconocer', form, {
    timeoutMs: LPR_TIMEOUT_MS,
    signal,
  })
}
