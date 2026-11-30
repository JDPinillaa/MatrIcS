import { Inject, Injectable } from '@nestjs/common';
import type { CobroSummary } from '../../../domain/access/access.types';
import {
  calculateOperationalDay,
  calculateOperationalDayClose,
} from '../../../domain/access/operational-day.calculator';
import type {
  PagoRecord,
  PaymentMethod,
} from '../../../domain/billing/payment.types';
import { BusinessValidationException } from '../../../domain/exceptions/business-validation.exception';
import { DomainConflictException } from '../../../domain/exceptions/domain-conflict.exception';
import { DomainNotFoundException } from '../../../domain/exceptions/domain-not-found.exception';
import { CLOCK_PORT, type IClock } from '../../../domain/ports/clock.port';
import {
  COBRO_CAJA_REPOSITORY_PORT,
  type ICobroCajaRepository,
} from '../../../domain/ports/cobro-caja.repository.port';
import {
  PAGO_REPOSITORY_PORT,
  type IPagoRepository,
} from '../../../domain/ports/pago.repository.port';

export interface RegistrarPagoCommand {
  cobroId: number;
  llaveIdempotencia: string;
  metodo: PaymentMethod;
  usuarioId: number;
}

/**
 * Contrato de respuesta de HU-06 (`PagoResponse` en openapi.yaml).
 */
export interface RegistrarPagoResult {
  pagoId: number;
  cobroId: number;
  monto: number;
  metodo: PaymentMethod;
  llaveIdempotencia: string;
  paseVigenteHasta: string;
  pagadoEn: string;
  idempotenteReutilizado: boolean;
}

/**
 * Caso de uso HU-06: registra un pago de forma idempotente.
 * El método (Efectivo, Datáfono o QR Bre-B) se persiste tal como lo elige el
 * operador; en el MVP no existe integración real con pasarela.
 *
 * Estrategia de idempotencia:
 *  1. Si la llave de idempotencia ya existe, se devuelve el pago registrado.
 *  2. Si el cobro ya está PAGADO (aunque la llave sea distinta), se devuelve el
 *     pago existente sin insertar dinero de nuevo.
 *  3. Si otra petición gana la carrera, la base de datos rechaza el segundo
 *     INSERT y este caso de uso reconcilia contra el pago ya persistido.
 *
 * El monto se toma de `cobros.valor_aplicado` (tarifa histórica RN-07), nunca
 * del cliente, y el pase diario (RN-03) se calcula a partir del día operativo
 * del cobro: vigente hasta las 05:59:59.999 del día calendario siguiente.
 */
@Injectable()
export class RegistrarPagoUseCase {
  constructor(
    @Inject(COBRO_CAJA_REPOSITORY_PORT)
    private readonly cobroCajaRepository: ICobroCajaRepository,
    @Inject(PAGO_REPOSITORY_PORT)
    private readonly pagoRepository: IPagoRepository,
    @Inject(CLOCK_PORT)
    private readonly clock: IClock,
  ) {}

  async execute(command: RegistrarPagoCommand): Promise<RegistrarPagoResult> {
    const now = this.clock.now();
    const cobro = await this.findCharge(command.cobroId);

    const pagoConLlave = await this.pagoRepository.findByLlaveIdempotencia(
      command.llaveIdempotencia,
    );
    if (pagoConLlave) {
      return this.resolveExistingPayment(pagoConLlave, cobro);
    }

    if (cobro.estado === 'PAGADO') {
      return this.resolveAlreadyPaidCharge(cobro);
    }

    this.assertChargeIsPayable(cobro, now);

    try {
      const pago = await this.pagoRepository.registrarPago({
        cobroId: cobro.id,
        usuarioId: command.usuarioId,
        metodo: command.metodo,
        llaveIdempotencia: command.llaveIdempotencia,
        pagadoEn: now,
      });

      if (pago) {
        return this.buildResult(pago, cobro, false);
      }
    } catch (error) {
      if (isConflict(error, 'DUPLICATE_IDEMPOTENCY_KEY')) {
        const pago = await this.pagoRepository.findByLlaveIdempotencia(
          command.llaveIdempotencia,
        );
        if (pago) {
          return this.resolveExistingPayment(pago, cobro);
        }
      }
      if (!isConflict(error, 'CHARGE_ALREADY_PAID')) {
        throw error;
      }
    }

    // Otra petición concurrente registró el pago entre la lectura y la escritura.
    return this.resolveConcurrentPayment(cobro.id);
  }

  private async findCharge(cobroId: number): Promise<CobroSummary> {
    const cobro = await this.cobroCajaRepository.findById(cobroId);
    if (!cobro) {
      throw new DomainNotFoundException(
        `No se encontró el cobro con id ${cobroId}.`,
        'CHARGE_NOT_FOUND',
      );
    }
    return cobro;
  }

  private assertChargeIsPayable(cobro: CobroSummary, now: Date): void {
    if (cobro.estado === 'EXENTO') {
      throw new BusinessValidationException(
        'El cobro está exento de pago y no requiere registro en caja.',
        'CHARGE_EXEMPT',
      );
    }

    if (cobro.estado === 'ANULADO') {
      throw new DomainConflictException(
        'El cobro está anulado y no puede registrarse su pago.',
        'CHARGE_VOIDED',
      );
    }

    if (cobro.estado !== 'PENDIENTE') {
      throw new DomainConflictException(
        `El cobro se encuentra en estado ${cobro.estado} y no admite pago.`,
        'CHARGE_NOT_PAYABLE',
      );
    }

    const currentOperationalDay = calculateOperationalDay(now);
    if (cobro.fechaDiaOperativo > currentOperationalDay) {
      throw new BusinessValidationException(
        `La fecha de día operativo del cobro (${cobro.fechaDiaOperativo}) es posterior al día operativo actual (${currentOperationalDay}).`,
        'CHARGE_OPERATIONAL_DAY_INVALID',
      );
    }

    if (cobro.valorAplicado <= 0) {
      throw new BusinessValidationException(
        'El cobro no tiene un monto a pagar en caja.',
        'CHARGE_WITHOUT_AMOUNT',
      );
    }
  }

  private resolveExistingPayment(
    pago: PagoRecord,
    cobro: CobroSummary,
  ): RegistrarPagoResult {
    if (pago.cobroId !== cobro.id) {
      throw new DomainConflictException(
        'La llave de idempotencia ya fue utilizada para otro cobro.',
        'IDEMPOTENCY_KEY_REUSED',
      );
    }

    return this.buildResult(pago, cobro, true);
  }

  private async resolveAlreadyPaidCharge(
    cobro: CobroSummary,
  ): Promise<RegistrarPagoResult> {
    const pago = await this.pagoRepository.findByCobroId(cobro.id);
    if (!pago) {
      throw new DomainConflictException(
        'El cobro figura como PAGADO pero no tiene una transacción asociada.',
        'PAYMENT_INCONSISTENT',
      );
    }

    return this.buildResult(pago, cobro, true);
  }

  private async resolveConcurrentPayment(
    cobroId: number,
  ): Promise<RegistrarPagoResult> {
    const cobro = await this.findCharge(cobroId);

    if (cobro.estado !== 'PAGADO') {
      throw new DomainConflictException(
        'No fue posible registrar el pago del cobro.',
        'PAYMENT_NOT_REGISTERED',
      );
    }

    return this.resolveAlreadyPaidCharge(cobro);
  }

  private buildResult(
    pago: PagoRecord,
    cobro: CobroSummary,
    idempotenteReutilizado: boolean,
  ): RegistrarPagoResult {
    const paymentOperationalDay = calculateOperationalDay(
      new Date(pago.pagadoEn),
    );
    const effectivePassDay =
      cobro.fechaDiaOperativo < paymentOperationalDay
        ? paymentOperationalDay
        : cobro.fechaDiaOperativo;

    return {
      pagoId: pago.id,
      cobroId: pago.cobroId,
      monto: pago.monto,
      metodo: pago.metodo,
      llaveIdempotencia: pago.llaveIdempotencia,
      paseVigenteHasta:
        calculateOperationalDayClose(effectivePassDay).toISOString(),
      pagadoEn: pago.pagadoEn,
      idempotenteReutilizado,
    };
  }
}

function isConflict(error: unknown, code: string): boolean {
  return error instanceof DomainConflictException && error.code === code;
}
