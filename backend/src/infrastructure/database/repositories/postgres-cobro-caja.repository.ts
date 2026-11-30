import { Inject, Injectable } from '@nestjs/common';
import type { CobroSummary } from '../../../domain/access/access.types';
import type { ICobroCajaRepository } from '../../../domain/ports/cobro-caja.repository.port';
import {
  DATABASE_CONNECTION_PORT,
  type IDatabaseConnection,
} from '../../../domain/ports/database-connection.port';
import {
  COBRO_FROM_JOINS,
  COBRO_SELECT_FIELDS,
} from './cobro-query.sql';
import { mapCobroRow, type CobroRow } from './row-mappers';

/**
 * Consultas de cobros requeridas por la caja (HU-06).
 * Separa la búsqueda PENDIENTE de la consulta histórica de HU-08 (ISP).
 */
@Injectable()
export class PostgresCobroCajaRepository implements ICobroCajaRepository {
  constructor(
    @Inject(DATABASE_CONNECTION_PORT)
    private readonly db: IDatabaseConnection,
  ) {}

  async findPendingByPlate(
    placa: string,
    sedeId: number,
    fechaDiaOperativo: string,
  ): Promise<CobroSummary | null> {
    const rows = await this.db.query<CobroRow>(
      `SELECT ${COBRO_SELECT_FIELDS}
       ${COBRO_FROM_JOINS}
       WHERE c.placa = $1
         AND c.sede_id = $2
         AND c.fecha_dia_operativo <= $3::date
         AND c.estado = 'PENDIENTE'
       ORDER BY c.fecha_dia_operativo DESC, c.id DESC
       LIMIT 1`,
      [placa, sedeId, fechaDiaOperativo],
    );

    const row = rows[0];
    return row ? mapCobroRow(row) : null;
  }

  async findById(cobroId: number): Promise<CobroSummary | null> {
    const rows = await this.db.query<CobroRow>(
      `SELECT ${COBRO_SELECT_FIELDS}
       ${COBRO_FROM_JOINS}
       WHERE c.id = $1
       LIMIT 1`,
      [cobroId],
    );

    const row = rows[0];
    return row ? mapCobroRow(row) : null;
  }
}
