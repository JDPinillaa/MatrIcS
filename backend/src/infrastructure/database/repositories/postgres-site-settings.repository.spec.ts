import type {
  IDatabaseConnection,
  ITransactionConnection,
} from '../../../domain/ports/database-connection.port';
import { DomainConflictException } from '../../../domain/exceptions/domain-conflict.exception';
import { DomainNotFoundException } from '../../../domain/exceptions/domain-not-found.exception';
import { PostgresSiteSettingsRepository } from './postgres-site-settings.repository';

type RowsFor = (sql: string) => unknown[];

function buildRepository(rowsFor: RowsFor) {
  const query = jest.fn(async (sql: string) => rowsFor(sql));
  const db = {
    query,
    transaction: jest.fn(
      async (work: (tx: ITransactionConnection) => Promise<unknown>) =>
        work({ query: query as ITransactionConnection['query'] }),
    ),
    checkConnection: jest.fn(),
  } as unknown as IDatabaseConnection;

  return { repository: new PostgresSiteSettingsRepository(db), db, query };
}

const allRows: RowsFor = (sql) => {
  if (sql.includes('UPDATE sedes')) {
    return [{ id: 1 }];
  }
  if (sql.includes('UPDATE tarifas')) {
    return [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
  }
  if (sql.includes('UPDATE franjas_horarias')) {
    return [{ id: 1 }, { id: 2 }];
  }
  if (sql.includes('UPDATE cupos')) {
    return [{ id: 1 }, { id: 2 }];
  }
  return [];
};

const completeInput = {
  carroDiurna: 10000,
  carroNocturna: 7000,
  motoDiurna: 0,
  motoNocturna: 0,
  diurnaInicio: '06:00',
  diurnaFin: '18:00',
  nocturnaInicio: '18:00',
  nocturnaFin: '06:00',
  capacidadCarros: 40,
  capacidadMotos: 25,
  umbralConfianza: 80,
};

describe('PostgresSiteSettingsRepository (HU-02)', () => {
  it('updateAll escribe dentro de una sola transacción', async () => {
    const { repository, db } = buildRepository(allRows);

    await expect(repository.updateAll(1, completeInput)).resolves.toBeUndefined();
    expect(db.transaction).toHaveBeenCalledTimes(1);
  });

  it('updateAll revierte con 404 si la sede activa no existe', async () => {
    const { repository, query } = buildRepository((sql) =>
      sql.includes('UPDATE sedes') ? [] : allRows(sql),
    );

    await expect(repository.updateAll(99, completeInput)).rejects.toBeInstanceOf(
      DomainNotFoundException,
    );
    // No debe intentar actualizar tarifas/franjas/cupos de una sede inexistente.
    expect(query).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['tarifas', 'UPDATE tarifas', 2],
    ['franjas horarias', 'UPDATE franjas_horarias', 1],
    ['cupos', 'UPDATE cupos', 1],
  ])(
    'updateAll falla si la configuración de %s está incompleta',
    async (_nombre, marker, returnedRows) => {
      const { repository } = buildRepository((sql) => {
        if (sql.includes(marker)) {
          return Array.from({ length: returnedRows }, (_, index) => ({
            id: index + 1,
          }));
        }
        return allRows(sql);
      });

      await expect(
        repository.updateAll(1, completeInput),
      ).rejects.toBeInstanceOf(DomainConflictException);
    },
  );

  it('updateTariffs falla si no actualiza las 4 tarifas esperadas', async () => {
    const { repository } = buildRepository(() => [{ id: 1 }, { id: 2 }]);

    await expect(
      repository.updateTariffs(1, {
        carroDiurna: 10000,
        carroNocturna: 7000,
        motoDiurna: 0,
        motoNocturna: 0,
      }),
    ).rejects.toMatchObject({ code: 'SITE_SETTINGS_INCOMPLETE' });
  });

  it('updateTimeBands falla si no actualiza las 2 franjas esperadas', async () => {
    const { repository } = buildRepository(() => [{ id: 1 }]);

    await expect(
      repository.updateTimeBands(1, {
        diurnaInicio: '06:00',
        diurnaFin: '18:00',
        nocturnaInicio: '18:00',
        nocturnaFin: '06:00',
      }),
    ).rejects.toMatchObject({ code: 'SITE_SETTINGS_INCOMPLETE' });
  });

  it('updateCapacities falla si no actualiza los 2 cupos esperados', async () => {
    const { repository } = buildRepository(() => []);

    await expect(
      repository.updateCapacities(1, {
        capacidadCarros: 40,
        capacidadMotos: 25,
      }),
    ).rejects.toMatchObject({ code: 'SITE_SETTINGS_INCOMPLETE' });
  });
});
