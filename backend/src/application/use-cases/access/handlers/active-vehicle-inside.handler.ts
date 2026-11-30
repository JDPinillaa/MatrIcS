import type { IEventoAccesoRepository } from '../../../../domain/ports/evento-acceso.repository.port';
import {
  AbstractEntryValidationHandler,
  type EntryBlockedOutcome,
  type EntryValidationContext,
} from './entry-validation.handler';

/**
 * Eslabón Anti-Passback (HU-03 / F-07): impide registrar un segundo ingreso
 * para un vehículo cuyo último movimiento autorizado ya fue una ENTRADA,
 * evitando descontar cupos duplicados o dejar ocupación fantasma.
 */
export class ActiveVehicleInsideHandler extends AbstractEntryValidationHandler {
  constructor(private readonly eventoAccesoRepository: IEventoAccesoRepository) {
    super();
  }

  async handle(
    context: EntryValidationContext,
  ): Promise<EntryBlockedOutcome | null> {
    if (this.eventoAccesoRepository.findLatestAllowedByPlateAndSede) {
      const latestEvent =
        await this.eventoAccesoRepository.findLatestAllowedByPlateAndSede(
          context.placa,
          context.sede.id,
        );

      if (latestEvent?.tipoEvento === 'ENTRADA') {
        return {
          allowed: false,
          requiereValidacionManual: false,
          resultadoBarrera: 'CERRADA',
          motivo: `Barrera Cerrada: El vehículo ${context.placa} ya registra un ingreso activo en esta sede`,
        };
      }
    }

    return super.handle(context);
  }
}
