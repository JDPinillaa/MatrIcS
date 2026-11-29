import type { CobroSummary } from '../../../domain/access/access.types';
import { BusinessValidationException } from '../../../domain/exceptions/business-validation.exception';
import { DomainNotFoundException } from '../../../domain/exceptions/domain-not-found.exception';
import type { ICobroCajaRepository } from '../../../domain/ports/cobro-caja.repository.port';
import { ConsultarCobroPendienteUseCase } from './consultar-cobro-pendiente.use-case';

const FIXED_NOW = new Date('2026-11-21T15:00:00.000Z'); // 10:00 en Bogotá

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

function buildUseCase() {
  const cobroCajaRepository: jest.Mocked<ICobroCajaRepository> = {
    findPendingByPlate: jest.fn(),
    findById: jest.fn(),
  };
  const useCase = new ConsultarCobroPendienteUseCase(cobroCajaRepository, {
    now: () => FIXED_NOW,
  });
  return { useCase, cobroCajaRepository };
}

describe('ConsultarCobroPendienteUseCase (HU-06: cobro pendiente por placa)', () => {
  it('Caso de Éxito: normaliza la placa y busca el cobro PENDIENTE del día operativo actual', async () => {
    const { useCase, cobroCajaRepository } = buildUseCase();
    const cobro = buildCobro();
    cobroCajaRepository.findPendingByPlate.mockResolvedValue(cobro);

    const result = await useCase.execute({ placa: '  abc123  ', sedeId: 1 });

    expect(result).toEqual(cobro);
    expect(cobroCajaRepository.findPendingByPlate).toHaveBeenCalledWith(
      'ABC123',
      1,
      '2026-11-21',
    );
  });

  it('calcula el día operativo en el servidor (05:00 AM del 22 sigue siendo el 21)', async () => {
    const { useCase, cobroCajaRepository } = buildUseCase();
    const cobro = buildCobro();
    cobroCajaRepository.findPendingByPlate.mockResolvedValue(cobro);

    const earlyMorningUseCase = new ConsultarCobroPendienteUseCase(
      cobroCajaRepository,
      { now: () => new Date('2026-11-22T10:00:00.000Z') }, // 05:00 en Bogotá
    );

    await earlyMorningUseCase.execute({ placa: 'ABC123', sedeId: 1 });

    expect(cobroCajaRepository.findPendingByPlate).toHaveBeenCalledWith(
      'ABC123',
      1,
      '2026-11-21',
    );
  });

  it('Caso sin resultados: responde 404 de dominio cuando no hay cobro PENDIENTE', async () => {
    const { useCase, cobroCajaRepository } = buildUseCase();
    cobroCajaRepository.findPendingByPlate.mockResolvedValue(null);

    await expect(
      useCase.execute({ placa: 'ZZZ999', sedeId: 1 }),
    ).rejects.toMatchObject<Partial<DomainNotFoundException>>({
      name: 'DomainNotFoundException',
      code: 'PENDING_CHARGE_NOT_FOUND',
    });
  });

  it('rechaza una placa con formato inválido sin consultar la base de datos', async () => {
    const { useCase, cobroCajaRepository } = buildUseCase();

    await expect(
      useCase.execute({ placa: 'AB12', sedeId: 1 }),
    ).rejects.toBeInstanceOf(BusinessValidationException);

    expect(cobroCajaRepository.findPendingByPlate).not.toHaveBeenCalled();
  });
});
