import { Inject, Injectable } from '@nestjs/common';
import type { CobroSummary } from '../../../domain/access/access.types';
import { calculateOperationalDay } from '../../../domain/access/operational-day.calculator';
import { PlateClassifier } from '../../../domain/access/plate-classifier';
import { DomainNotFoundException } from '../../../domain/exceptions/domain-not-found.exception';
import { CLOCK_PORT, type IClock } from '../../../domain/ports/clock.port';
import {
  COBRO_CAJA_REPOSITORY_PORT,
  type ICobroCajaRepository,
} from '../../../domain/ports/cobro-caja.repository.port';

export interface ConsultarCobroPendienteQuery {
  placa: string;
  sedeId: number;
}

/**
 * Caso de uso HU-06: consulta el cobro PENDIENTE del día operativo actual por placa.
 * La placa se normaliza y valida con la misma estrategia del carril (Strategy),
 * y el día operativo se calcula en el servidor con el reloj inyectado (DIP).
 */
@Injectable()
export class ConsultarCobroPendienteUseCase {
  constructor(
    @Inject(COBRO_CAJA_REPOSITORY_PORT)
    private readonly cobroCajaRepository: ICobroCajaRepository,
    @Inject(CLOCK_PORT)
    private readonly clock: IClock,
    private readonly plateClassifier: PlateClassifier = new PlateClassifier(),
  ) {}

  async execute(query: ConsultarCobroPendienteQuery): Promise<CobroSummary> {
    const { placa } = this.plateClassifier.classify(query.placa);
    const fechaDiaOperativo = calculateOperationalDay(this.clock.now());

    const cobro = await this.cobroCajaRepository.findPendingByPlate(
      placa,
      query.sedeId,
      fechaDiaOperativo,
    );

    if (!cobro) {
      throw new DomainNotFoundException(
        `No se encontró un cobro PENDIENTE para la placa ${placa} en el día operativo ${fechaDiaOperativo}.`,
        'PENDING_CHARGE_NOT_FOUND',
      );
    }

    return cobro;
  }
}
