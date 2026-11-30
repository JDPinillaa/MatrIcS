import type {
  ChargeStatus,
  CobroSummary,
  VehicleType,
} from '../../../domain/access/access.types';
import type { PaymentMethod } from '../../../domain/billing/payment.types';

/** Fila cruda de un cobro enriquecida con el tipo de vehículo y el pago (si existe). */
export interface CobroRow {
  id: string | number;
  sede_id: string | number;
  placa: string;
  tipo_vehiculo: VehicleType;
  fecha_dia_operativo: string;
  franja_aplicada: string;
  valor_aplicado: string | number;
  estado: ChargeStatus;
  generado_en: Date | string;
  pagado_en: Date | string | null;
  metodo_pago?: PaymentMethod | null;
}

export function toIsoTimestamp(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Traduce una fila de PostgreSQL al contrato de dominio `CobroSummary`. */
export function mapCobroRow(row: CobroRow): CobroSummary {
  return {
    id: Number(row.id),
    sedeId: Number(row.sede_id),
    placa: row.placa,
    tipoVehiculo: row.tipo_vehiculo,
    fechaDiaOperativo: row.fecha_dia_operativo,
    franjaAplicada: row.franja_aplicada,
    valorAplicado: Number(row.valor_aplicado),
    estado: row.estado,
    generadoEn: toIsoTimestamp(row.generado_en),
    pagadoEn: row.pagado_en === null ? null : toIsoTimestamp(row.pagado_en),
    metodoPago: row.metodo_pago ?? null,
  };
}
