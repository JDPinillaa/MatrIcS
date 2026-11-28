import { BusinessValidationException } from '../../../domain/exceptions/business-validation.exception';
import { DomainNotFoundException } from '../../../domain/exceptions/domain-not-found.exception';
import type { ISiteSettingsRepository } from '../../../domain/ports/site-settings.repository.port';
import type { SiteSettings } from '../../../domain/settings/site-settings.types';
import { siteSettingsFixture } from './site-settings.fixture';
import { UpdateTimeBandsUseCase } from './update-time-bands.use-case';

describe('UpdateTimeBandsUseCase (HU-02)', () => {
  const valid = {
    diurnaInicio: '06:00',
    diurnaFin: '18:00',
    nocturnaInicio: '18:00',
    nocturnaFin: '06:00',
  };

  function build(found: SiteSettings | null = siteSettingsFixture) {
    const repository: jest.Mocked<ISiteSettingsRepository> = {
      findBySedeId: jest.fn().mockResolvedValue(found),
      updateTariffs: jest.fn(),
      updateTimeBands: jest.fn().mockResolvedValue(undefined),
      updateCapacities: jest.fn(),
      updateAll: jest.fn(),
    };
    return { useCase: new UpdateTimeBandsUseCase(repository), repository };
  }

  it('Caso de Éxito: guarda franjas contiguas que cubren las 24 horas', async () => {
    const { useCase, repository } = build();

    await expect(useCase.execute(1, valid)).resolves.toEqual(siteSettingsFixture);
    expect(repository.updateTimeBands).toHaveBeenCalledWith(1, valid);
  });

  it('rechaza franjas con huecos o solapamientos sin escribir', async () => {
    const { useCase, repository } = build();

    await expect(
      useCase.execute(1, { ...valid, nocturnaInicio: '19:00' }),
    ).rejects.toBeInstanceOf(BusinessValidationException);
    expect(repository.updateTimeBands).not.toHaveBeenCalled();
  });

  it('lanza 404 si la sede no existe', async () => {
    const { useCase, repository } = build(null);

    await expect(useCase.execute(99, valid)).rejects.toBeInstanceOf(
      DomainNotFoundException,
    );
    expect(repository.updateTimeBands).not.toHaveBeenCalled();
  });
});
