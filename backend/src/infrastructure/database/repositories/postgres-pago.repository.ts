import { Inject, Injectable } from '@nestjs/common';
import type {
  PagoRecord,
  PaymentMethod,
  RegistrarPagoInput,
} from '../../../domain/billing/payment.types';
import { DomainConflictException } from '../../../domain/exceptions/domain-conflict.exception';
import type { IPagoRepository } from '../../../domain/ports/pago.repository.port';
import {
  DATABASE_CONNECTION_PORT,
  type IDatabaseConnection,
} from '../../../domain/ports/database-connection.port';
import { toIsoTimestamp } from './row-mappers';

interface PagoRow {
  id: string | number;
  cobro_id: string | number;
  usuario_id: string | number;
  monto: string | number;
  metodo: PaymentMethod;
  llave_idempotencia: string;
  pagado_en: Date | string;
}

const UNIQUE_VIOLATION = '23505';
const IDEMPOTENCY_KEY_CONSTRAINT = 'uq_pagos_llave_idempotencia';
const CHARGE_PAYMENT_CONSTRAINT = 'uq_pagos_cobro';

const PAGO_SELECT_FIELDS = `
  p.id,
  p.cobro_id,
  p.usuario_id,
  p.monto,
  p.metodo,
  p.llave_idempotencia,
  p.pagado_en`;

/**
 * Repositorio PostgreSQL de pagos (HU-06).
 *
 * La idempotencia se garantiza en dos niveles:
 *  1. La llave única `uq_pagos_llave_idempotencia` evita repetir una petición.
 *  2. `uq_pagos_cobro` garantiza un único pago por cobro, incluso con llaves
 *     distintas (doble clic / reintentos del cliente).
 *
 * `registrarPago` ejecuta el UPDATE del cobro y el INSERT del pago en una sola
 * sentencia con CTE, de modo que nunca queda un cobro PAGADO sin su transacción.
 */
@Injectable()
export class PostgresPagoRepository implements IPagoRepository {
  constructor(
    @Inject(DATABASE_CONNECTION_PORT)
    private readonly db: IDatabaseConnection,
  ) {}

  async registrarPago(input: RegistrarPagoInput): Promise<PagoRecord | null> {
    let rows: PagoRow[];
    try {
      rows = await this.db.query<PagoRow>(
        `WITH cobro_pendiente AS (
           SELECT c.id, c.valor_aplicado
           FROM cobros c
           WHERE c.id = $1::bigint
             AND c.estado = 'PENDIENTE'
           FOR UPDATE
         ),
         nuevo_pago AS (
           INSERT INTO pagos (
             cobro_id, usuario_id, monto, metodo, llave_idempotencia, pagado_en
           )
           SELECT cp.id, $2::bigint, cp.valor_aplicado, $3::varchar,
                  $4::varchar, $5::timestamptz
           FROM cobro_pendiente cp
           ON CONFLICT (cobro_id) DO NOTHING
           RETURNING id, cobro_id, usuario_id, monto, metodo,
                     llave_idempotencia, pagado_en
         ),
         cobro_actualizado AS (
           UPDATE cobros c
           SET estado = 'PAGADO'
           FROM nuevo_pago np
           WHERE c.id = np.cobro_id
             AND c.estado = 'PENDIENTE'
           RETURNING c.id
         )
         SELECT np.id, np.cobro_id, np.usuario_id, np.monto, np.metodo,
                np.llave_idempotencia, np.pagado_en
         FROM nuevo_pago np
         INNER JOIN cobro_actualizado ca ON ca.id = np.cobro_id`,
        [
          input.cobroId,
          input.usuarioId,
          input.metodo,
          input.llaveIdempotencia,
          input.pagadoEn,
        ],
      );
    } catch (error) {
      this.rethrowPaymentConflict(error);
      throw error;
    }

    const row = rows[0];
    return row ? this.toPagoRecord(row) : null;
  }

  async findByCobroId(cobroId: number): Promise<PagoRecord | null> {
    const rows = await this.db.query<PagoRow>(
      `SELECT ${PAGO_SELECT_FIELDS}
       FROM pagos p
       WHERE p.cobro_id = $1
       LIMIT 1`,
      [cobroId],
    );

    const row = rows[0];
    return row ? this.toPagoRecord(row) : null;
  }

  async findByLlaveIdempotencia(
    llaveIdempotencia: string,
  ): Promise<PagoRecord | null> {
    const rows = await this.db.query<PagoRow>(
      `SELECT ${PAGO_SELECT_FIELDS}
       FROM pagos p
       WHERE p.llave_idempotencia = $1
       LIMIT 1`,
      [llaveIdempotencia],
    );

    const row = rows[0];
    return row ? this.toPagoRecord(row) : null;
  }

  private toPagoRecord(row: PagoRow): PagoRecord {
    return {
      id: Number(row.id),
      cobroId: Number(row.cobro_id),
      usuarioId: Number(row.usuario_id),
      monto: Number(row.monto),
      metodo: row.metodo,
      llaveIdempotencia: row.llave_idempotencia,
      pagadoEn: toIsoTimestamp(row.pagado_en),
    };
  }

  /**
   * Traduce las violaciones únicas de pagos a excepciones de dominio.
   * El caso de uso las usa para resolver reintentos idempotentes.
   */
  private rethrowPaymentConflict(error: unknown): void {
    const constraint = uniqueConstraintOf(error);

    if (constraint === IDEMPOTENCY_KEY_CONSTRAINT) {
      throw new DomainConflictException(
        'La llave de idempotencia ya fue utilizada en otro pago',
        'DUPLICATE_IDEMPOTENCY_KEY',
      );
    }

    if (constraint === CHARGE_PAYMENT_CONSTRAINT) {
      throw new DomainConflictException(
        'El cobro indicado ya registra un pago',
        'CHARGE_ALREADY_PAID',
      );
    }
  }
}

function uniqueConstraintOf(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }

  const { code, constraint } = error as {
    code?: unknown;
    constraint?: unknown;
  };

  if (code !== UNIQUE_VIOLATION || typeof constraint !== 'string') {
    return null;
  }

  return constraint;
}
