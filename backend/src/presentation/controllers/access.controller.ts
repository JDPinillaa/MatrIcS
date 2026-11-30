import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { GetConfidenceThresholdUseCase } from '../../application/use-cases/access/get-confidence-threshold.use-case';
import {
  GetSedeCapacitiesUseCase,
  type SedeCapacitiesSummary,
} from '../../application/use-cases/access/get-sede-capacities.use-case';
import {
  RegisterEntryUseCase,
  type RegisterEntryResult,
} from '../../application/use-cases/access/register-entry.use-case';
import {
  RegisterExitUseCase,
  type RegisterExitResult,
} from '../../application/use-cases/access/register-exit.use-case';
import { UpdateConfidenceThresholdUseCase } from '../../application/use-cases/access/update-confidence-threshold.use-case';
import {
  ValidateManualAccessUseCase,
  type ValidateManualAccessResult,
} from '../../application/use-cases/access/validate-manual-access.use-case';
import type { SedeConfig } from '../../domain/access/access.types';
import type { UsuarioAutenticado } from '../../domain/auth/auth.types';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import { RegistroAccesoDto } from '../dto/registro-acceso.dto';
import {
  ActualizarUmbralConfianzaDto,
  ValidacionManualDto,
} from '../dto/validacion-manual.dto';

/**
 * Operación de carriles de entrada y salida: exclusiva del rol OPERADOR (HU-01).
 */
@Roles('OPERADOR')
@Controller()
export class AccessController {
  constructor(
    private readonly registerEntryUseCase: RegisterEntryUseCase,
    private readonly registerExitUseCase: RegisterExitUseCase,
    private readonly validateManualAccessUseCase: ValidateManualAccessUseCase,
    private readonly getConfidenceThresholdUseCase: GetConfidenceThresholdUseCase,
    private readonly updateConfidenceThresholdUseCase: UpdateConfidenceThresholdUseCase,
    private readonly getSedeCapacitiesUseCase: GetSedeCapacitiesUseCase,
  ) {}

  @Post('accesos/ingreso')
  async registrarIngreso(
    @Body() dto: RegistroAccesoDto,
  ): Promise<RegisterEntryResult> {
    return this.registerEntryUseCase.execute({
      sedeId: dto.sedeId,
      placa: dto.placa,
      confianzaLectura: dto.confianzaLectura,
    });
  }

  @Post('accesos/validacion-manual')
  @HttpCode(HttpStatus.OK)
  async validarLecturaManual(
    @Body() dto: ValidacionManualDto,
    @CurrentUser() usuario: UsuarioAutenticado | undefined,
  ): Promise<ValidateManualAccessResult> {
    return this.validateManualAccessUseCase.execute({
      sedeId: dto.sedeId,
      tipoEvento: dto.tipoEvento,
      accion: dto.accion,
      placaCorregida: dto.placaCorregida,
      confianzaOriginal: dto.confianzaOriginal,
      usuarioId: usuario?.id,
    });
  }

  @Post('accesos/salida')
  @HttpCode(HttpStatus.OK)
  async registrarSalida(
    @Body() dto: RegistroAccesoDto,
  ): Promise<RegisterExitResult> {
    return this.registerExitUseCase.execute({
      sedeId: dto.sedeId,
      placa: dto.placa,
      confianzaLectura: dto.confianzaLectura,
    });
  }

  @Roles('ADMINISTRADOR', 'OPERADOR')
  @Get('sedes/:sedeId/umbral-confianza')
  async obtenerUmbralConfianza(
    @Param('sedeId', ParseIntPipe) sedeId: number,
  ): Promise<SedeConfig> {
    return this.getConfidenceThresholdUseCase.execute(sedeId);
  }

  @Roles('ADMINISTRADOR', 'OPERADOR')
  @Get('sedes/:sedeId/cupos')
  async obtenerCuposSede(
    @Param('sedeId', ParseIntPipe) sedeId: number,
  ): Promise<SedeCapacitiesSummary> {
    return this.getSedeCapacitiesUseCase.execute(sedeId);
  }

  @Roles('ADMINISTRADOR')
  @Put('sedes/:sedeId/umbral-confianza')
  async actualizarUmbralConfianza(
    @Param('sedeId', ParseIntPipe) sedeId: number,
    @Body() dto: ActualizarUmbralConfianzaDto,
  ): Promise<SedeConfig> {
    return this.updateConfidenceThresholdUseCase.execute(
      sedeId,
      dto.umbralConfianza,
    );
  }
}
