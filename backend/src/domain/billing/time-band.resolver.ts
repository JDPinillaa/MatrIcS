import type { TarifaFranja } from './billing.types';

const BOGOTA_UTC_OFFSET_SECONDS = -5 * 60 * 60;
const SECONDS_PER_DAY = 24 * 60 * 60;

/**
 * Convierte `HH:MM` o `HH:MM:SS` en segundos desde la medianoche.
 */
export function parseTimeOfDay(value: string): number {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(value.trim());
  if (!match) {
    throw new Error(`Hora inválida: "${value}"`);
  }

  const [, hours, minutes, seconds = '0'] = match;
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

/**
 * Segundos transcurridos desde la medianoche en hora de Bogotá (UTC-5, sin horario de verano).
 */
export function secondsOfDayInBogota(instant: Date): number {
  const localSeconds =
    Math.floor(instant.getTime() / 1000) + BOGOTA_UTC_OFFSET_SECONDS;
  return ((localSeconds % SECONDS_PER_DAY) + SECONDS_PER_DAY) % SECONDS_PER_DAY;
}

/**
 * Indica si un instante cae dentro de la franja.
 * La hora de inicio es inclusiva y la hora fin es exclusiva (06:00–18:00 cubre
 * hasta 17:59:59), y se soportan franjas que cruzan la medianoche
 * (p. ej. NOCTURNA 18:00 a 06:00).
 */
export function isWithinTimeBand(
  instant: Date,
  band: Pick<TarifaFranja, 'horaInicio' | 'horaFin'>,
): boolean {
  const now = secondsOfDayInBogota(instant);
  const start = parseTimeOfDay(band.horaInicio);
  const end = parseTimeOfDay(band.horaFin);

  if (start === end) {
    return false;
  }

  if (start < end) {
    return now >= start && now < end;
  }

  return now >= start || now < end;
}

/**
 * Retorna la tarifa de la franja en la que cae el instante de ingreso, o null si ninguna aplica.
 */
export function resolveTimeBand(
  instant: Date,
  tarifas: readonly TarifaFranja[],
): TarifaFranja | null {
  return tarifas.find((tarifa) => isWithinTimeBand(instant, tarifa)) ?? null;
}
