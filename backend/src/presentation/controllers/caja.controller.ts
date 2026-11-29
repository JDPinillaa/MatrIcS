import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { ConsultarCobroPendienteUseCase } from '../../application/use-cases/caja/consultar-cobro-pendiente.use-case';
import {
  RegistrarPagoUseCase,
  type RegistrarPagoResult,
} from '../../application/use-cases/caja/registrar-pago.use-case';
import type { CobroSummary } from '../../domain/access/access.types';
import type { UsuarioAutenticado } from '../../domain/auth/auth.types';
import { AuthenticationException } from '../../domain/exceptions/authentication.exception';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import {
  ConsultarCobroPendienteQueryDto,
  RegistrarPagoDto,
} from '../dto/caja.dto';

/**
 * Operación de caja (HU-06): consulta del cobro pendiente por placa y registro
 * idempotente del pago con el método elegido por el operador. Exclusiva del rol OPERADOR.
 */
@Roles('OPERADOR')
@Controller()
export class CajaController {
  constructor(
    private readonly consultarCobroPendienteUseCase: ConsultarCobroPendienteUseCase,
    private readonly registrarPagoUseCase: RegistrarPagoUseCase,
  ) {}

  @Get('cobros/pendiente')
  async consultarCobroPendiente(
    @Query() query: ConsultarCobroPendienteQueryDto,
  ): Promise<CobroSummary> {
    return this.consultarCobroPendienteUseCase.execute({
      placa: query.placa,
      sedeId: query.sedeId,
    });
  }

  @Post('pagos')
  @HttpCode(HttpStatus.CREATED)
  async registrarPago(
    @Body() dto: RegistrarPagoDto,
    @CurrentUser() usuario: UsuarioAutenticado | undefined,
  ): Promise<RegistrarPagoResult> {
    if (!usuario) {
      throw new AuthenticationException(
        'Se requiere una sesión de operador para registrar el pago.',
        'AUTHENTICATION_REQUIRED',
      );
    }

    return this.registrarPagoUseCase.execute({
      cobroId: dto.cobroId,
      llaveIdempotencia: dto.llaveIdempotencia,
      metodo: dto.metodo,
      usuarioId: usuario.id,
    });
  }
}
