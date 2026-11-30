/**
 * Types mirrored from `backend/openapi.yaml`.
 * Keep them in sync with the OpenAPI contract when the backend changes.
 */

export type VehicleType = 'CARRO' | 'MOTO'

export type UserRole = 'OPERADOR' | 'ADMINISTRADOR'

export type HealthResponse = {
  status: string
  service: string
  timestamp: string
  database: 'connected' | 'disconnected'
}

export type LoginRequest = {
  email: string
  password: string
}

export type UsuarioPerfil = {
  id: number
  nombreCompleto: string
  email: string
  rol: UserRole
  activo: boolean
}

export type LoginResponse = {
  accessToken: string
  usuario: UsuarioPerfil
}

export type AccessEventType = 'ENTRADA' | 'SALIDA'

export type BarrierResult = 'ABIERTA' | 'CERRADA' | 'LLENO'

export type ManualValidationAction = 'CONFIRMAR' | 'DESCARTAR'

export type SedeConfigDto = {
  id: number
  nombre: string
  umbralConfianza: number
  activa: boolean
}

export type SedeCapacitiesSummaryDto = {
  sedeId: number
  nombreSede: string
  umbralConfianza: number
  cupos: CapacitySettingDto[]
}

export type BandName = 'DIURNA' | 'NOCTURNA'

export type TariffSettingDto = {
  tipoVehiculo: VehicleType
  franja: BandName
  valor: number
}

export type TimeBandSettingDto = {
  nombre: BandName
  horaInicio: string
  horaFin: string
}

export type CapacitySettingDto = {
  tipoVehiculo: VehicleType
  capacidadMaxima: number
  ocupados: number
  disponibles: number
}

export type SiteSettingsDto = {
  sedeId: number
  nombreSede: string
  umbralConfianza: number
  tarifas: TariffSettingDto[]
  franjas: TimeBandSettingDto[]
  cupos: CapacitySettingDto[]
}

export type UpdateTariffsRequest = {
  carroDiurna: number
  carroNocturna: number
  motoDiurna: number
  motoNocturna: number
}

export type UpdateTimeBandsRequest = {
  diurnaInicio: string
  diurnaFin: string
  nocturnaInicio: string
  nocturnaFin: string
}

export type UpdateCapacitiesRequest = {
  capacidadCarros: number
  capacidadMotos: number
}

/** Actualización atómica de toda la parametrización de la sede (HU-02). */
export type UpdateConfigurationRequest = UpdateTariffsRequest &
  UpdateTimeBandsRequest &
  UpdateCapacitiesRequest & {
    umbralConfianza: number
  }

export type EventoAccesoDto = {
  id: number
  sedeId: number
  tipoVehiculo: VehicleType
  usuarioId: number | null
  placa: string
  tipoEvento: AccessEventType
  confianzaLectura: number
  lecturaManual: boolean
  fechaHora: string
  resultadoBarrera: BarrierResult
  motivo: string | null
}

export type CobroSummaryDto = {
  id: number
  sedeId: number
  placa: string
  tipoVehiculo: VehicleType
  fechaDiaOperativo: string
  franjaAplicada: string
  valorAplicado: number
  estado: 'PENDIENTE' | 'PAGADO' | 'EXENTO' | 'ANULADO'
  generadoEn: string
  pagadoEn: string | null
  metodoPago?: PaymentMethod | null
}

export type RegistroAccesoRequest = {
  sedeId: number
  placa: string
  confianzaLectura: number
}

export type ResultadoIngresoResponse = {
  requiereValidacionManual: boolean
  resultadoBarrera: BarrierResult
  motivo: string
  evento: EventoAccesoDto | null
  cobro: CobroSummaryDto | null
}

export type ResultadoSalidaResponse = {
  requiereValidacionManual: boolean
  resultadoBarrera: BarrierResult
  motivo: string
  evento: EventoAccesoDto | null
}

export type ValidacionManualRequest = {
  sedeId: number
  tipoEvento: AccessEventType
  accion: ManualValidationAction
  placaCorregida?: string
  confianzaOriginal?: number
}

export type ResultadoValidacionManualResponse = {
  descartado: boolean
  resultadoBarrera: BarrierResult
  motivo: string
  evento: EventoAccesoDto | null
  cobro: CobroSummaryDto | null
}

export type PaymentMethod = 'EFECTIVO' | 'DATAFONO' | 'QR_BRE_B'

export type RegistrarPagoRequest = {
  cobroId: number
  llaveIdempotencia: string
  metodo: PaymentMethod
}

export type PagoResponseDto = {
  pagoId: number
  cobroId: number
  monto: number
  metodo: PaymentMethod
  llaveIdempotencia: string
  paseVigenteHasta: string
  pagadoEn: string
  idempotenteReutilizado: boolean
}

export type OcrOrigin = 'OCR_FASTAPI' | 'SIMULADOR'

/** Respuesta de POST /lpr/reconocer (HU-09). */
export type ResultadoReconocimientoPlaca = {
  placa: string | null
  confianza: number
  origen: OcrOrigin
  requiereValidacionManual: boolean
  detalle: string | null
}
