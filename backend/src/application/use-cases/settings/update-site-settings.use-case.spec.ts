import { BusinessValidationException } from '../../../domain/exceptions/business-validation.exception';
import { DomainNotFoundException } from '../../../domain/exceptions/domain-not-found.exception';
import type { ISiteSettingsRepository } from '../../../domain/ports/site-settings.repository.port';
import type {
  SiteSettings,
  SiteSettingsUpdateInput,
} from '../../../domain/settings/site-settings.types';
import { siteSettingsFixture } from './site-settings.fixture';
import { UpdateSiteSettingsUseCase } from './update-site-settings.use-case';

describe('UpdateSiteSettingsUseCase (HU-02)', () => {
  const valid: SiteSettingsUpdateInput = {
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

  function build(found: SiteSettings | null = siteSettingsFixture) {
    const repository: jest.Mocked<ISiteSettingsRepository> = {
      findBySedeId: jest.fn().mockResolvedValue(found),
      updateTariffs: jest.fn(),
      updateTimeBands: jest.fn(),
      updateCapacities: jest.fn(),
      updateAll: jest.fn().mockResolvedValue(undefined),
    };
    return { useCase: new UpdateSiteSettingsUseCase(repository), repository };
  }

  it('Caso de Éxito: guarda toda la configuración en una sola escritura', async () => {
    const { useCase, repository } = build();

    await expect(useCase.execute(1, valid)).resolves.toEqual(siteSettingsFixture);
    expect(repository.updateAll).toHaveBeenCalledTimes(1);
    expect(repository.updateAll).toHaveBeenCalledWith(1, valid);
  });

  it('Caso de Error RN-02: nocturna >= diurna no escribe en BD', async () => {
    const { useCase, repository } = build();

    await expect(
      useCase.execute(1, { ...valid, carroNocturna: 11000 }),
    ).rejects.toBeInstanceOf(BusinessValidationException);
    expect(repository.updateAll).not.toHaveBeenCalled();
  });

  it('rechaza franjas con huecos sin escribir en BD', async () => {
    const { useCase, repository } = build();

    await expect(
      useCase.execute(1, { ...valid, diurnaFin: '17:00' }),
    ).rejects.toBeInstanceOf(BusinessValidationException);
    expect(repository.updateAll).not.toHaveBeenCalled();
  });

  it('rechaza capacidad negativa o por debajo de los ocupados', async () => {
    const { useCase, repository } = build();

    await expect(
      useCase.execute(1, { ...valid, capacidadCarros: -1 }),
    ).rejects.toBeInstanceOf(BusinessValidationException);
    await expect(
      useCase.execute(1, { ...valid, capacidadCarros: 5 }),
    ).rejects.toThrow(/ocupados/);
    expect(repository.updateAll).not.toHaveBeenCalled();
  });

  it('rechaza un umbral de confianza fuera de 0–100', async () => {
    const { useCase, repository } = build();

    await expect(
      useCase.execute(1, { ...valid, umbralConfianza: 101 }),
    ).rejects.toBeInstanceOf(BusinessValidationException);
    expect(repository.updateAll).not.toHaveBeenCalled();
  });

  it('lanza 404 si la sede no existe', async () => {
    const { useCase, repository } = build(null);

    await expect(useCase.execute(99, valid)).rejects.toBeInstanceOf(
      DomainNotFoundException,
    );
    expect(repository.updateAll).not.toHaveBeenCalled();
  });
});
