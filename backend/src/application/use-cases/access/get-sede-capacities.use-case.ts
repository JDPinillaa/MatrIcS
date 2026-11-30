import { Inject, Injectable } from '@nestjs/common';
import type { VehicleType } from '../../../domain/access/access.types';
import { DomainNotFoundException } from '../../../domain/exceptions/domain-not-found.exception';
import {
  CUPO_REPOSITORY_PORT,
  type ICupoRepository,
} from '../../../domain/ports/cupo.repository.port';
import {
  SEDE_CONFIG_REPOSITORY_PORT,
  type ISedeConfigRepository,
} from '../../../domain/ports/sede-config.repository.port';

export interface SedeCapacityItem {
  tipoVehiculo: VehicleType;
  capacidadMaxima: number;
  ocupados: number;
  disponibles: number;
}

export interface SedeCapacitiesSummary {
  sedeId: number;
  nombreSede: string;
  umbralConfianza: number;
  cupos: SedeCapacityItem[];
}

/**
 * Caso de uso HU-03 / F-07: entrega al operador de carril el aforo actual por tipo de vehículo
 * sin exponer la configuración comercial exclusiva del administrador (ISP).
 */
@Injectable()
export class GetSedeCapacitiesUseCase {
  constructor(
    @Inject(SEDE_CONFIG_REPOSITORY_PORT)
    private readonly sedeConfigRepository: ISedeConfigRepository,
    @Inject(CUPO_REPOSITORY_PORT)
    private readonly cupoRepository: ICupoRepository,
  ) {}

  async execute(sedeId: number): Promise<SedeCapacitiesSummary> {
    const sede = await this.sedeConfigRepository.findActiveById(sedeId);
    if (!sede) {
      throw new DomainNotFoundException(
        `No se encontró una sede activa con id ${sedeId}.`,
        'SITE_NOT_FOUND',
      );
    }

    const snapshots = this.cupoRepository.findBySedeId
      ? await this.cupoRepository.findBySedeId(sedeId)
      : [];

    return {
      sedeId: sede.id,
      nombreSede: sede.nombre,
      umbralConfianza: sede.umbralConfianza,
      cupos: snapshots.map((cupo) => ({
        tipoVehiculo: cupo.tipoVehiculo,
        capacidadMaxima: cupo.capacidadMaxima,
        ocupados: cupo.ocupados,
        disponibles: Math.max(0, cupo.capacidadMaxima - cupo.ocupados),
      })),
    };
  }
}
