import type {
  IDatabaseConnection,
  ITransactionConnection,
} from '../../../domain/ports/database-connection.port';
import { PostgresCobroCajaRepository } from './postgres-cobro-caja.repository';

class FakeDatabase implements IDatabaseConnection {
  readonly calls: Array<{ sql: string; params?: unknown[] }> = [];
  result: unknown[] = [];

  async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T[]> {
    this.calls.push({ sql, params });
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

const ROW = {
  id: '55',
  sede_id: '1',
  placa: 'ABC123',
  tipo_vehiculo: 'CARRO',
  fecha_dia_operativo: '2026-11-21',
  franja_aplicada: 'DIURNA',
  valor_aplicado: '4000.00',
  estado: 'PENDIENTE',
  generado_en: new Date('2026-11-21T13:10:00.000Z'),
  pagado_en: null,
};

describe('PostgresCobroCajaRepository (HU-06)', () => {
  it('busca únicamente el cobro PENDIENTE de la placa, sede y día operativo', async () => {
    const db = new FakeDatabase();
    db.result = [ROW];
    const repository = new PostgresCobroCajaRepository(db);

    const cobro = await repository.findPendingByPlate('ABC123', 1, '2026-11-21');

    expect(cobro).toMatchObject({
      id: 55,
      placa: 'ABC123',
      valorAplicado: 4000,
      estado: 'PENDIENTE',
      pagadoEn: null,
    });
    expect(db.calls[0].sql).toContain("c.estado = 'PENDIENTE'");
    expect(db.calls[0].params).toEqual(['ABC123', 1, '2026-11-21']);
  });

  it('recupera un cobro por id para resolver pagos idempotentes', async () => {
    const db = new FakeDatabase();
    db.result = [{ ...ROW, estado: 'PAGADO', pagado_en: new Date('2026-11-21T15:00:00.000Z') }];
    const repository = new PostgresCobroCajaRepository(db);

    const cobro = await repository.findById(55);

    expect(cobro).toMatchObject({
      id: 55,
      estado: 'PAGADO',
      pagadoEn: '2026-11-21T15:00:00.000Z',
    });
    expect(db.calls[0].sql).toContain('WHERE c.id = $1');
    expect(db.calls[0].params).toEqual([55]);
  });

  it('retorna null si no hay coincidencia', async () => {
    const db = new FakeDatabase();
    db.result = [];
    const repository = new PostgresCobroCajaRepository(db);

    await expect(
      repository.findPendingByPlate('ZZZ999', 1, '2026-11-21'),
    ).resolves.toBeNull();
    await expect(repository.findById(999)).resolves.toBeNull();
  });
});
