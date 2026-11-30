import { Inject, Injectable } from '@nestjs/common';
import type { SedeConfig } from '../../../domain/access/access.types';
import { DomainNotFoundException } from '../../../domain/exceptions/domain-not-found.exception';
import {
  SEDE_CONFIG_REPOSITORY_PORT,
  type ISedeConfigRepository,
} from '../../../domain/ports/sede-config.repository.port';

/**
 * Caso de uso HU-04: obtiene la configuración operativa básica (nombre y umbral de confianza)
 * de una sede activa, manteniendo el controlador desacoplado de los repositorios (SRP/DIP).
 */
@Injectable()
export class GetConfidenceThresholdUseCase {
  constructor(
    @Inject(SEDE_CONFIG_REPOSITORY_PORT)
    private readonly sedeConfigRepository: ISedeConfigRepository,
  ) {}

  async execute(sedeId: number): Promise<SedeConfig> {
    const sede = await this.sedeConfigRepository.findActiveById(sedeId);
    if (!sede) {
      throw new DomainNotFoundException(
        `No se encontró una sede activa con id ${sedeId}.`,
        'SITE_NOT_FOUND',
      );
    }
    return sede;
  }
}
