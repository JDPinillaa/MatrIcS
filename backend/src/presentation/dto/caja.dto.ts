import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import {
  PAYMENT_METHODS,
  type PaymentMethod,
} from '../../domain/billing/payment.types';

export class ConsultarCobroPendienteQueryDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @Matches(/^[A-Z]{3}[0-9]{2}[0-9A-Z]?$/, {
    message:
      'placa debe cumplir el formato colombiano: AAA123 para carro o AAA12A/AAA12 para moto',
  })
  placa!: string;

  @Type(() => Number)
  @IsInt({ message: 'sedeId debe ser un número entero' })
  @Min(1, { message: 'sedeId debe ser mayor o igual a 1' })
  sedeId!: number;
}

export class RegistrarPagoDto {
  @Type(() => Number)
  @IsInt({ message: 'cobroId debe ser un número entero' })
  @Min(1, { message: 'cobroId debe ser mayor o igual a 1' })
  cobroId!: number;

  @IsUUID('all', { message: 'llaveIdempotencia debe ser un UUID válido' })
  @MaxLength(80, {
    message: 'llaveIdempotencia no puede superar los 80 caracteres',
  })
  llaveIdempotencia!: string;

  @IsIn(PAYMENT_METHODS, {
    message: 'metodo debe ser EFECTIVO, DATAFONO o QR_BRE_B',
  })
  metodo!: PaymentMethod;
}
