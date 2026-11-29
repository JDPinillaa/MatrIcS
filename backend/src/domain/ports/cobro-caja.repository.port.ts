import type { CobroSummary } from '../access/access.types';

export const COBRO_CAJA_REPOSITORY_PORT = Symbol('COBRO_CAJA_REPOSITORY_PORT');

/**
 * Puerto segregado de solo lectura que necesita la caja (ISP):
 * buscar el cobro PENDIENTE por placa y recuperar un cobro por su id
 * para resolver pagos idempotentes.
 */
export interface ICobroCajaRepository {
  findPendingByPlate(
    placa: string,
    sedeId: number,
    fechaDiaOperativo: string,
  ): Promise<CobroSummary | null>;
  findById(cobroId: number): Promise<CobroSummary | null>;
}
