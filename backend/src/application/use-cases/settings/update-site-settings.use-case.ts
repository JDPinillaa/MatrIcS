import { Inject, Injectable } from '@nestjs/common';
import type { VehicleType } from '../../../domain/access/access.types';
import {
  SITE_SETTINGS_REPOSITORY_PORT,
  type ISiteSettingsRepository,
} from '../../../domain/ports/site-settings.repository.port';
import { assertValidCapacity } from '../../../domain/settings/capacity.policy';
import { assertValidConfidenceThreshold } from '../../../domain/settings/confidence.policy';
import type {
  SiteSettings,
  SiteSettingsUpdateInput,
} from '../../../domain/settings/site-settings.types';
import { assertValidTariffs } from '../../../domain/settings/tariff.policy';
import { assertBandsCoverTheDay } from '../../../domain/settings/time-band.policy';
import { requireSiteSettings } from './require-site-settings';

/**
 * Caso de uso HU-02: guarda toda la parametrización de la sede en una sola
 * transacción, validando RN-01, RN-02, franjas y cupos antes de escribir.
 */
@Injectable()
export class UpdateSiteSettingsUseCase {
  constructor(
    @Inject(SITE_SETTINGS_REPOSITORY_PORT)
    private readonly repository: ISiteSettingsRepository,
  ) {}

  async execute(
    sedeId: number,
    input: SiteSettingsUpdateInput,
  ): Promise<SiteSettings> {
    const current = await requireSiteSettings(this.repository, sedeId);
    const occupiedOf = (tipo: VehicleType): number =>
      current.cupos.find((cupo) => cupo.tipoVehiculo === tipo)?.ocupados ?? 0;

    assertValidTariffs(input);
    assertBandsCoverTheDay(input);
    assertValidCapacity('CARRO', input.capacidadCarros, occupiedOf('CARRO'));
    assertValidCapacity('MOTO', input.capacidadMotos, occupiedOf('MOTO'));
    assertValidConfidenceThreshold(input.umbralConfianza);

    await this.repository.updateAll(sedeId, input);
    return requireSiteSettings(this.repository, sedeId);
  }
}
