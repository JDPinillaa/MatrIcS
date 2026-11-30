import { BusinessValidationException } from '../exceptions/business-validation.exception';
import { assertBandsCoverTheDay } from './time-band.policy';

describe('Política de franjas horarias (HU-02)', () => {
  const bands = (
    diurnaInicio: string,
    diurnaFin: string,
    nocturnaInicio: string,
    nocturnaFin: string,
  ) => ({ diurnaInicio, diurnaFin, nocturnaInicio, nocturnaFin });

  it.each([
    ['las del seed (HH:MM)', bands('06:00', '18:00', '18:00', '06:00')],
    ['el formato del contrato (HH:MM:SS)', bands('06:00:00', '18:00:00', '18:00:00', '06:00:00')],
    ['otro corte válido', bands('07:00', '19:00', '19:00', '07:00')],
    ['una franja diurna que cruza la medianoche', bands('20:00', '06:00', '06:00', '20:00')],
  ])('acepta %s', (_name, input) => {
    expect(() => assertBandsCoverTheDay(input)).not.toThrow();
  });

  it.each([
    ['un hueco entre franjas', bands('06:00', '18:00', '19:00', '06:00')],
    ['un solapamiento', bands('06:00', '19:00', '18:00', '06:00')],
    ['dos franjas que cubren todo el día', bands('00:00', '23:59', '00:00', '23:59')],
    ['una franja de duración cero', bands('00:00', '00:00', '00:00', '00:00')],
  ])('rechaza %s', (_name, input) => {
    expect(() => assertBandsCoverTheDay(input)).toThrow(BusinessValidationException);
  });
});