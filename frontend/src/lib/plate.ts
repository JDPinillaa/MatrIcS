import type { VehicleType } from '../api/types'

const CAR_PLATE_REGEX = /^[A-Z]{3}[0-9]{3}$/
const MOTO_PLATE_REGEX = /^[A-Z]{3}[0-9]{2}[A-Z]?$/

export type PlateClassification =
  | { valid: true; normalized: string; vehicleType: VehicleType }
  | { valid: false; normalized: string; error: string }

export function normalizePlate(rawPlate: string): string {
  return rawPlate.trim().toUpperCase()
}

/**
 * Validates and classifies a Colombian plate. Mirrors the backend
 * `PlateClassifier` so the cashier gets immediate feedback before the request.
 */
export function classifyPlate(rawPlate: string): PlateClassification {
  const normalized = normalizePlate(rawPlate)

  if (CAR_PLATE_REGEX.test(normalized)) {
    return { valid: true, normalized, vehicleType: 'CARRO' }
  }

  if (MOTO_PLATE_REGEX.test(normalized)) {
    return { valid: true, normalized, vehicleType: 'MOTO' }
  }

  return {
    valid: false,
    normalized,
    error: `Formato de placa inválido ("${normalized || rawPlate}"). Use AAA123 para carro o AAA12A / AAA12 para moto.`,
  }
}
