import { BusinessValidationException } from '../exceptions/business-validation.exception';

/** El umbral de confianza del LPR se expresa en porcentaje (0–100). */
export function assertValidConfidenceThreshold(umbral: number): void {
  if (!Number.isFinite(umbral) || umbral < 0 || umbral > 100) {
    throw new BusinessValidationException(
      'El umbral de confianza debe ser un número entre 0 y 100.',
      'INVALID_CONFIDENCE_RANGE',
    );
  }
}
