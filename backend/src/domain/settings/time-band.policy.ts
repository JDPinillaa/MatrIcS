import {parseTimeOfDay} from '../billing/time-band.resolver';
import { BusinessValidationException} from '../exceptions/business-validation.exception';
import type {TimeBandsInput} from './site-settings.types';

const SECONDS_PER_DAY = 24 * 60 * 60;

/** Duración de una franja con hora fin exclusiva. */
function lengthOfBand(start: number, end: number): number {
  return ((end - start + SECONDS_PER_DAY) % SECONDS_PER_DAY);
}

/**
 * Las franjas diurna y nocturna deben repartirse las 24 hrs sin solaparse y sin dejar huecos.
 * La hora fin de cada franja es exclusiva: debe coincidir con el inicio de la otra.
 */
export function assertBandsCoverTheDay(input: TimeBandsInput): void {
  const dayStart = parseTimeOfDay(input.diurnaInicio);
  const dayEnd = parseTimeOfDay(input.diurnaFin);
  const nightStart = parseTimeOfDay(input.nocturnaInicio);
  const nightEnd = parseTimeOfDay(input.nocturnaFin);

  const dayThenNight = dayEnd === nightStart;
  const nightThenDay = nightEnd === dayStart;
  const dayLength = lengthOfBand(dayStart, dayEnd);
  const nightLength = lengthOfBand(nightStart, nightEnd);
  const coversWholeDay =
    dayLength > 0 &&
    nightLength > 0 &&
    dayLength + nightLength === SECONDS_PER_DAY;

  if (!dayThenNight || !nightThenDay || !coversWholeDay) {
    throw new BusinessValidationException(
      'Las franjas diurna y nocturna no pueden solaparse ni dejar horas sin cubrir: cada una debe empezar justo cuando termina la otra.',
      'INVALID_TIME_BANDS',
    );
  }
}
