/**
 * Día operativo actual en `America/Bogota`: inicia a las 06:00 y termina a las
 * 05:59:59 del día calendario siguiente (S-02). Se usa para consultar los
 * cobros del turno sin depender de la zona horaria del navegador.
 */
export function currentOperationalDay(now: Date = new Date()): string {
  const BOGOTA_OFFSET_MS = 5 * 60 * 60 * 1000
  const OPERATIONAL_DAY_START_MS = 6 * 60 * 60 * 1000
  const shifted = new Date(
    now.getTime() - BOGOTA_OFFSET_MS - OPERATIONAL_DAY_START_MS,
  )
  return shifted.toISOString().slice(0, 10)
}
