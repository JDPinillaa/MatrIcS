import type { PagoRecord, RegistrarPagoInput } from '../billing/payment.types';

export const PAGO_REPOSITORY_PORT = Symbol('PAGO_REPOSITORY_PORT');

/**
 * Puerto de escritura/lectura de pagos (HU-06).
 *
 * `registrarPago` debe ejecutarse de forma atómica en PostgreSQL: marca el cobro
 * PENDIENTE como PAGADO e inserta la transacción en una sola sentencia. Si el
 * cobro ya no está PENDIENTE (pago concurrente), retorna `null` sin duplicar dinero.
 */
export interface IPagoRepository {
  registrarPago(input: RegistrarPagoInput): Promise<PagoRecord | null>;
  findByCobroId(cobroId: number): Promise<PagoRecord | null>;
  findByLlaveIdempotencia(llaveIdempotencia: string): Promise<PagoRecord | null>;
}
