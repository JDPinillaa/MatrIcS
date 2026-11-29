const BOGOTA_UTC_OFFSET_HOURS = -5;
const OPERATIONAL_DAY_START_HOUR = 6;
const TOTAL_SHIFT_MS =
  (BOGOTA_UTC_OFFSET_HOURS - OPERATIONAL_DAY_START_HOUR) * 60 * 60 * 1000;

/**
 * Calcula la fecha del día operativo (`YYYY-MM-DD`) según el Supuesto S-02:
 * el día operativo inicia a las 06:00:00 y finaliza a las 05:59:59 del día
 * calendario siguiente en zona horaria `America/Bogota` (UTC-5, sin DST).
 * Equivale a `fn_dia_operativo(p_instante)` en `database/init/01-schema.sql`.
 */
export function calculateOperationalDay(instant: Date): string {
  const shifted = new Date(instant.getTime() + TOTAL_SHIFT_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Instante de cierre del día operativo (RN-03): el último milisegundo antes de
 * las 06:00:00 del día calendario siguiente en `America/Bogota`.
 *
 * Para el día operativo `2026-11-21` el pase es válido hasta
 * `2026-11-22T05:59:59.999-05:00` (10:59:59.999Z), de modo que un reingreso a
 * las 05:59:59 del mismo día operativo sigue reconocido.
 */
export function calculateOperationalDayClose(operationalDay: string): Date {
  const start = new Date(`${operationalDay}T06:00:00-05:00`);
  if (Number.isNaN(start.getTime())) {
    throw new RangeError(
      `Día operativo inválido: "${operationalDay}". Use el formato YYYY-MM-DD.`,
    );
  }
  return new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
}
