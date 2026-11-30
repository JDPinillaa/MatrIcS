import type { CobroSummary } from '../../../domain/access/access.types';
import type {
  PagoRecord,
  PaymentMethod,
  RegistrarPagoInput,
} from '../../../domain/billing/payment.types';
import { BusinessValidationException } from '../../../domain/exceptions/business-validation.exception';
import { DomainConflictException } from '../../../domain/exceptions/domain-conflict.exception';
import type { ICobroCajaRepository } from '../../../domain/ports/cobro-caja.repository.port';
import type { IPagoRepository } from '../../../domain/ports/pago.repository.port';
import { RegistrarPagoUseCase } from './registrar-pago.use-case';

const FIXED_NOW = new Date('2026-11-21T15:00:00.000Z'); // 10:00 en Bogotá
const IDEMPOTENCY_KEY = '550e8400-e29b-41d4-a716-446655440000';
const OTHER_IDEMPOTENCY_KEY = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

function buildCobro(overrides: Partial<CobroSummary> = {}): CobroSummary {
  return {
    id: 55,
    sedeId: 1,
    placa: 'ABC123',
    tipoVehiculo: 'CARRO',
    fechaDiaOperativo: '2026-11-21',
    franjaAplicada: 'DIURNA',
    valorAplicado: 4000,
    estado: 'PENDIENTE',
    generadoEn: '2026-11-21T13:10:00.000Z',
    pagadoEn: null,
    ...overrides,
  };
}

/**
 * Repositorio en memoria que reproduce las restricciones únicas de PostgreSQL:
 * un pago por cobro (`uq_pagos_cobro`) y una llave por pago (`uq_pagos_llave_idempotencia`).
 */
class InMemoryCaja implements ICobroCajaRepository, IPagoRepository {
  readonly pagos: PagoRecord[] = [];
  private nextPagoId = 1;

  constructor(readonly cobros: CobroSummary[]) {}

  async findPendingByPlate(
    placa: string,
    sedeId: number,
    fechaDiaOperativo: string,
  ): Promise<CobroSummary | null> {
    return (
      this.cobros.find(
        (cobro) =>
          cobro.placa === placa &&
          cobro.sedeId === sedeId &&
          cobro.fechaDiaOperativo === fechaDiaOperativo &&
          cobro.estado === 'PENDIENTE',
      ) ?? null
    );
  }

  async findById(cobroId: number): Promise<CobroSummary | null> {
    return this.cobros.find((cobro) => cobro.id === cobroId) ?? null;
  }

  async registrarPago(input: RegistrarPagoInput): Promise<PagoRecord | null> {
    const cobro = this.cobros.find((item) => item.id === input.cobroId);
    if (!cobro || cobro.estado !== 'PENDIENTE') {
      return null;
    }

    if (this.pagos.some((pago) => pago.cobroId === input.cobroId)) {
      throw new DomainConflictException(
        'El cobro indicado ya registra un pago',
        'CHARGE_ALREADY_PAID',
      );
    }

    if (
      this.pagos.some(
        (pago) => pago.llaveIdempotencia === input.llaveIdempotencia,
      )
    ) {
      throw new DomainConflictException(
        'La llave de idempotencia ya fue utilizada en otro pago',
        'DUPLICATE_IDEMPOTENCY_KEY',
      );
    }

    const pago: PagoRecord = {
      id: this.nextPagoId++,
      cobroId: cobro.id,
      usuarioId: input.usuarioId,
      monto: cobro.valorAplicado,
      metodo: input.metodo,
      llaveIdempotencia: input.llaveIdempotencia,
      pagadoEn: input.pagadoEn.toISOString(),
    };

    this.pagos.push(pago);
    cobro.estado = 'PAGADO';
    cobro.pagadoEn = pago.pagadoEn;
    return pago;
  }

  async findByCobroId(cobroId: number): Promise<PagoRecord | null> {
    return this.pagos.find((pago) => pago.cobroId === cobroId) ?? null;
  }

  async findByLlaveIdempotencia(
    llaveIdempotencia: string,
  ): Promise<PagoRecord | null> {
    return (
      this.pagos.find(
        (pago) => pago.llaveIdempotencia === llaveIdempotencia,
      ) ?? null
    );
  }
}

function buildUseCase(cobros: CobroSummary[]) {
  const caja = new InMemoryCaja(cobros);
  const useCase = new RegistrarPagoUseCase(caja, caja, {
    now: () => FIXED_NOW,
  });
  return { useCase, caja };
}

function buildCommand(
  overrides: Partial<{
    cobroId: number;
    llaveIdempotencia: string;
    metodo: PaymentMethod;
  }> = {},
) {
  return {
    cobroId: 55,
    llaveIdempotencia: IDEMPOTENCY_KEY,
    metodo: 'EFECTIVO' as PaymentMethod,
    usuarioId: 2,
    ...overrides,
  };
}

describe('RegistrarPagoUseCase (HU-06: pago idempotente y pase diario)', () => {
  it('Caso de Éxito: marca el cobro PAGADO, registra operador/monto/fecha y emite pase hasta 05:59:59.999', async () => {
    const { useCase, caja } = buildUseCase([buildCobro()]);

    const result = await useCase.execute(buildCommand());

    expect(result).toEqual({
      pagoId: 1,
      cobroId: 55,
      monto: 4000,
      metodo: 'EFECTIVO',
      llaveIdempotencia: IDEMPOTENCY_KEY,
      paseVigenteHasta: '2026-11-22T10:59:59.999Z',
      pagadoEn: FIXED_NOW.toISOString(),
      idempotenteReutilizado: false,
    });
    expect(caja.cobros[0]).toMatchObject({
      estado: 'PAGADO',
      pagadoEn: FIXED_NOW.toISOString(),
    });
    expect(caja.pagos).toHaveLength(1);
    expect(caja.pagos[0]).toMatchObject({
      cobroId: 55,
      usuarioId: 2,
      monto: 4000,
      metodo: 'EFECTIVO',
      llaveIdempotencia: IDEMPOTENCY_KEY,
      pagadoEn: FIXED_NOW.toISOString(),
    });
  });

  it.each(['DATAFONO', 'QR_BRE_B'] as const)(
    'registra el pago con método %s sin integración adicional',
    async (metodo) => {
      const { useCase, caja } = buildUseCase([buildCobro()]);

      const result = await useCase.execute(buildCommand({ metodo }));

      expect(result.metodo).toBe(metodo);
      expect(caja.pagos).toHaveLength(1);
      expect(caja.pagos[0].metodo).toBe(metodo);
    },
  );

  it('Caso de Idempotencia: dos solicitudes con la misma llave no crean un segundo pago', async () => {
    const { useCase, caja } = buildUseCase([buildCobro()]);

    const first = await useCase.execute(buildCommand());
    const second = await useCase.execute(buildCommand());

    expect(second).toEqual({ ...first, idempotenteReutilizado: true });
    expect(caja.pagos).toHaveLength(1);
    expect(caja.pagos.filter((pago) => pago.cobroId === 55)).toHaveLength(1);
  });

  it('Caso de Idempotencia: repetir el pago con otra llave sobre un cobro PAGADO devuelve el pago existente sin duplicar dinero', async () => {
    const { useCase, caja } = buildUseCase([buildCobro()]);

    const first = await useCase.execute(buildCommand());
    const second = await useCase.execute(
      buildCommand({ llaveIdempotencia: OTHER_IDEMPOTENCY_KEY }),
    );

    expect(second).toEqual({ ...first, idempotenteReutilizado: true });
    expect(caja.pagos).toHaveLength(1);
  });

  it('rechaza reutilizar una llave de idempotencia para otro cobro', async () => {
    const { useCase, caja } = buildUseCase([
      buildCobro(),
      buildCobro({ id: 56, placa: 'XYZ12A', tipoVehiculo: 'MOTO', valorAplicado: 0 }),
    ]);

    await useCase.execute(buildCommand());

    await expect(
      useCase.execute(buildCommand({ cobroId: 56 })),
    ).rejects.toMatchObject<Partial<DomainConflictException>>({
      code: 'IDEMPOTENCY_KEY_REUSED',
    });

    expect(caja.pagos).toHaveLength(1);
    expect(caja.cobros[1].estado).toBe('PENDIENTE');
  });

  it('resuelve la carrera concurrente: si otra petición pagó primero, devuelve el pago ya persistido', async () => {
    const pending = buildCobro();
    const paid = buildCobro({
      estado: 'PAGADO',
      pagadoEn: FIXED_NOW.toISOString(),
    });
    const existingPayment: PagoRecord = {
      id: 12,
      cobroId: 55,
      usuarioId: 2,
      monto: 4000,
      metodo: 'EFECTIVO',
      llaveIdempotencia: IDEMPOTENCY_KEY,
      pagadoEn: FIXED_NOW.toISOString(),
    };

    const cobroRepository: jest.Mocked<ICobroCajaRepository> = {
      findById: jest
        .fn()
        .mockResolvedValueOnce(pending)
        .mockResolvedValueOnce(paid),
      findPendingByPlate: jest.fn(),
    };
    const pagoRepository: jest.Mocked<IPagoRepository> = {
      registrarPago: jest.fn().mockResolvedValue(null),
      findByCobroId: jest.fn().mockResolvedValue(existingPayment),
      findByLlaveIdempotencia: jest.fn().mockResolvedValue(null),
    };
    const useCase = new RegistrarPagoUseCase(
      cobroRepository,
      pagoRepository,
      { now: () => FIXED_NOW },
    );

    const result = await useCase.execute(buildCommand());

    expect(result).toMatchObject({
      pagoId: 12,
      cobroId: 55,
      idempotenteReutilizado: true,
    });
    expect(pagoRepository.registrarPago).toHaveBeenCalledTimes(1);
    expect(pagoRepository.findByCobroId).toHaveBeenCalledWith(55);
  });

  it('Caso de Error: cobro inexistente responde 404 de dominio', async () => {
    const { useCase } = buildUseCase([]);

    await expect(useCase.execute(buildCommand())).rejects.toMatchObject({
      name: 'DomainNotFoundException',
      code: 'CHARGE_NOT_FOUND',
    });
  });

  it('rechaza un cobro EXENTO (moto con tarifa $0, RN-01)', async () => {
    const { useCase } = buildUseCase([
      buildCobro({ estado: 'EXENTO', valorAplicado: 0 }),
    ]);

    await expect(useCase.execute(buildCommand())).rejects.toBeInstanceOf(
      BusinessValidationException,
    );
    await expect(useCase.execute(buildCommand())).rejects.toMatchObject({
      code: 'CHARGE_EXEMPT',
    });
  });

  it('rechaza un cobro ANULADO', async () => {
    const { useCase } = buildUseCase([buildCobro({ estado: 'ANULADO' })]);

    await expect(useCase.execute(buildCommand())).rejects.toMatchObject({
      code: 'CHARGE_VOIDED',
    });
  });

  it('permite liquidar en caja un cobro PENDIENTE de un día operativo anterior (pernocta) sin bloquear la salida', async () => {
    const { useCase, caja } = buildUseCase([
      buildCobro({ fechaDiaOperativo: '2026-11-20' }),
    ]);

    const result = await useCase.execute(buildCommand());

    expect(result).toMatchObject({
      cobroId: 55,
      monto: 4000,
      paseVigenteHasta: '2026-11-22T10:59:59.999Z',
      idempotenteReutilizado: false,
    });
    expect(caja.cobros[0].estado).toBe('PAGADO');
  });

  it('rechaza un cobro con fecha de día operativo futura', async () => {
    const { useCase } = buildUseCase([
      buildCobro({ fechaDiaOperativo: '2026-11-25' }),
    ]);

    await expect(useCase.execute(buildCommand())).rejects.toMatchObject({
      code: 'CHARGE_OPERATIONAL_DAY_INVALID',
    });
  });

  it('rechaza un cobro PENDIENTE sin monto a pagar', async () => {
    const { useCase } = buildUseCase([buildCobro({ valorAplicado: 0 })]);

    await expect(useCase.execute(buildCommand())).rejects.toMatchObject({
      code: 'CHARGE_WITHOUT_AMOUNT',
    });
  });
});
