import { Inject, Injectable } from '@nestjs/common';
import type { SedeConfig } from '../../../domain/access/access.types';
import { DomainNotFoundException } from '../../../domain/exceptions/domain-not-found.exception';
import {
  SEDE_CONFIG_REPOSITORY_PORT,
  type ISedeConfigRepository,
} from '../../../domain/ports/sede-config.repository.port';
import { assertValidConfidenceThreshold } from '../../../domain/settings/confidence.policy';

/**
 * Caso de uso HU-04: valida y actualiza el umbral mínimo de confianza LPR de una sede activa.
 */
@Injectable()
export class UpdateConfidenceThresholdUseCase {
  constructor(
    @Inject(SEDE_CONFIG_REPOSITORY_PORT)
    private readonly sedeConfigRepository: ISedeConfigRepository,
  ) {}

  async execute(sedeId: number, umbralConfianza: number): Promise<SedeConfig> {
    assertValidConfidenceThreshold(umbralConfianza);

    const updated = this.sedeConfigRepository.updateConfidenceThreshold
      ? await this.sedeConfigRepository.updateConfidenceThreshold(
          sedeId,
          umbralConfianza,
        )
      : null;

    if (!updated) {
      throw new DomainNotFoundException(
        `No se encontró una sede activa con id ${sedeId}.`,
        'SITE_NOT_FOUND',
      );
    }

    return updated;
  }
}
