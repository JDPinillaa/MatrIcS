import { apiClient } from '../lib/api-client'
import type {
  SiteSettingsDto,
  UpdateCapacitiesRequest,
  UpdateConfigurationRequest,
  UpdateTariffsRequest,
  UpdateTimeBandsRequest,
} from './types'

/** Consulta la configuración completa de una sede (HU-02). */
export function getSiteSettings(
  sedeId: number,
  signal?: AbortSignal,
): Promise<SiteSettingsDto> {
  return apiClient.get<SiteSettingsDto>(`/sedes/${sedeId}/configuracion`, {
    signal,
  })
}

export function updateTariffs(
  sedeId: number,
  body: UpdateTariffsRequest,
): Promise<SiteSettingsDto> {
  return apiClient.put<SiteSettingsDto>(`/sedes/${sedeId}/tarifas`, body)
}

export function updateTimeBands(
  sedeId: number,
  body: UpdateTimeBandsRequest,
): Promise<SiteSettingsDto> {
  return apiClient.put<SiteSettingsDto>(`/sedes/${sedeId}/franjas`, body)
}

export function updateCapacities(
  sedeId: number,
  body: UpdateCapacitiesRequest,
): Promise<SiteSettingsDto> {
  return apiClient.put<SiteSettingsDto>(`/sedes/${sedeId}/cupos`, body)
}

/**
 * Guarda tarifas, franjas, cupos y umbral en una sola transacción.
 * Evita que un fallo intermedio deje cambios parciales en la sede.
 */
export function updateConfiguration(
  sedeId: number,
  body: UpdateConfigurationRequest,
): Promise<SiteSettingsDto> {
  return apiClient.put<SiteSettingsDto>(
    `/sedes/${sedeId}/configuracion`,
    body,
  )
}
