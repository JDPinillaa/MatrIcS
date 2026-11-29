import type { RegistrarPagoInput } from '../../../domain/billing/payment.types';
import type {
  IDatabaseConnection,
  ITransactionConnection,
} from '../../../domain/ports/database-connection.port';
import { PostgresPagoRepository } from './postgres-pago.repository';

class FakeDatabase implements IDatabaseConnection {
  readonly calls: Array<{ sql: string; params?: unknown[] }> = [];
  result: unknown[] = [];
  error: unknown = null;

  async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T[]> {
    this.calls.push({ sql, params });
    if (this.error) {
      throw this.error;
    }
    return this.result as T[];
  }

  async transaction<T>(
    work: (tx: ITransactionConnection) => Promise<T>,
  ): Promise<T> {
    return work(this);
  }

  async checkConnection(): Promise<boolean> {
    return true;
  }
}

const PAGADO_EN = new Date('2026-11-21T15:00:00.000Z');

const INPUT: RegistrarPagoInput = {
  cobroId: 55,
  usuarioId: 2,
  metodo: 'EFECTIVO',
  llaveIdempotencia: '550e8400-e29b-41d4-a716-446655440000',
  pagadoEn: PAGADO_EN,
};

function buildRow(): Record<string, unknown> {
  return {
    id: '12',
    cobro_id: '55',
    usuario_id: '2',
    monto: '4000.00',
    metodo: 'EFECTIVO',
    llave_idempotencia: INPUT.llaveIdempotencia,
    pagado_en: PAGADO_EN,
  };
}

describe('PostgresPagoRepository (HU-06)', () => {
  it('registra el pago y actualiza el cobro en una sola sentencia atómica', async () => {
    const db = new FakeDatabase();
    db.result = [buildRow()];
    const repository = new PostgresPagoRepository(db);

    const pago = await repository.registrarPago(INPUT);

    expect(pago).toEqual({
      id: 12,
      cobroId: 55,
      usuarioId: 2,
      monto: 4000,
      metodo: 'EFECTIVO',
      llaveIdempotencia: INPUT.llaveIdempotencia,
      pagadoEn: PAGADO_EN.toISOString(),
    });

    const [{ sql, params }] = db.calls;
    expect(sql).toContain('FOR UPDATE');
    expect(sql).toContain('ON CONFLICT (cobro_id) DO NOTHING');
    expect(sql).toContain("SET estado = 'PAGADO'");
    expect(params).toEqual([
      55,
      2,
      'EFECTIVO',
      INPUT.llaveIdempotencia,
      PAGADO_EN,
    ]);
  });

  it('retorna null cuando el cobro ya no está PENDIENTE (pago concurrente)', async () => {
    const db = new FakeDatabase();
    db.result = [];
    const repository = new PostgresPagoRepository(db);

    await expect(repository.registrarPago(INPUT)).resolves.toBeNull();
  });

  it('traduce la llave de idempotencia duplicada a un conflicto de dominio', async () => {
    const db = new FakeDatabase();
    db.error = { code: '23505', constraint: 'uq_pagos_llave_idempotencia' };
    const repository = new PostgresPagoRepository(db);

    await expect(repository.registrarPago(INPUT)).rejects.toMatchObject({
      code: 'DUPLICATE_IDEMPOTENCY_KEY',
    });
  });

  it('traduce el pago duplicado por cobro a un conflicto de dominio', async () => {
    const db = new FakeDatabase();
    db.error = { code: '23505', constraint: 'uq_pagos_cobro' };
    const repository = new PostgresPagoRepository(db);

    await expect(repository.registrarPago(INPUT)).rejects.toMatchObject({
      code: 'CHARGE_ALREADY_PAID',
    });
  });

  it('deja pasar errores que no son violaciones de unicidad', async () => {
    const db = new FakeDatabase();
    const dbError = { code: '08006' };
    db.error = dbError;
    const repository = new PostgresPagoRepository(db);

    await expect(repository.registrarPago(INPUT)).rejects.toBe(dbError);
  });

  it('busca pagos por cobro y por llave de idempotencia', async () => {
    const db = new FakeDatabase();
    db.result = [buildRow()];
    const repository = new PostgresPagoRepository(db);

    await expect(repository.findByCobroId(55)).resolves.toMatchObject({
      id: 12,
      llaveIdempotencia: INPUT.llaveIdempotencia,
    });
    await expect(
      repository.findByLlaveIdempotencia(INPUT.llaveIdempotencia),
    ).resolves.toMatchObject({ id: 12, cobroId: 55 });

    expect(db.calls[0].params).toEqual([55]);
    expect(db.calls[1].params).toEqual([INPUT.llaveIdempotencia]);
  });

  it('retorna null cuando no existe pago', async () => {
    const db = new FakeDatabase();
    db.result = [];
    const repository = new PostgresPagoRepository(db);

    await expect(repository.findByCobroId(55)).resolves.toBeNull();
    await expect(
      repository.findByLlaveIdempotencia('llave'),
    ).resolves.toBeNull();
  });
});
