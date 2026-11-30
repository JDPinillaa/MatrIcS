import { Inject, Injectable } from '@nestjs/common';
import type { CobroSummary } from '../../../domain/access/access.types';
import type {
  CobroQueryFilters,
  ICobroConsultaRepository,
} from '../../../domain/ports/cobro-consulta.repository.port';
import {
  DATABASE_CONNECTION_PORT,
  type IDatabaseConnection,
} from '../../../domain/ports/database-connection.port';
import {
  COBRO_FROM_JOINS,
  COBRO_SELECT_FIELDS,
} from './cobro-query.sql';
import {
  mapCobroRow,
  type CobroRow,
} from './row-mappers';

@Injectable()
export class PostgresCobroConsultaRepository
  implements ICobroConsultaRepository
{
  constructor(
    @Inject(DATABASE_CONNECTION_PORT)
    private readonly db: IDatabaseConnection,
  ) {}

  async findByPlateSedeAndOperationalDay(
    placa: string,
    sedeId: number,
    operationalDay: string,
  ): Promise<CobroSummary | null> {
    const rows = await this.db.query<CobroRow>(
      `SELECT ${COBRO_SELECT_FIELDS}
       ${COBRO_FROM_JOINS}
       WHERE c.placa = $1
         AND c.sede_id = $2
         AND c.fecha_dia_operativo = $3::date
       LIMIT 1`,
      [placa, sedeId, operationalDay],
    );

    const row = rows[0];
    return row ? mapCobroRow(row) : null;
  }

  async findMany(filters: CobroQueryFilters = {}): Promise<CobroSummary[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.placa && filters.placa.trim().length > 0) {
      params.push(`%${filters.placa.trim().toUpperCase()}%`);
      conditions.push(`c.placa ILIKE $${params.length}`);
    }

    if (
      filters.fechaDiaOperativo &&
      filters.fechaDiaOperativo.trim().length > 0
    ) {
      params.push(filters.fechaDiaOperativo.trim());
      conditions.push(`c.fecha_dia_operativo = $${params.length}::date`);
    }

    if (filters.estado) {
      params.push(filters.estado);
      conditions.push(`c.estado = $${params.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = await this.db.query<CobroRow>(
      `SELECT ${COBRO_SELECT_FIELDS}
       ${COBRO_FROM_JOINS}
       ${whereClause}
       ORDER BY c.generado_en DESC, c.id DESC
       LIMIT 500`,
      params,
    );

    return rows.map((row) => mapCobroRow(row));
  }
}
