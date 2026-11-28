import { applyDecorators } from '@nestjs/common';
import { IsInt, IsNumber, Matches, Max, Min } from 'class-validator';

// Topes razonables para no desbordar en la BD.
const MAX_TARIFF = 99_999_999;
const MAX_CAPACITY = 1_000_000;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const MAX_TARIFF_LABEL = MAX_TARIFF.toLocaleString('es-CO');
const MAX_CAPACITY_LABEL = MAX_CAPACITY.toLocaleString('es-CO');

const TariffValue = (label: string) =>
  applyDecorators(
    IsNumber(
      { maxDecimalPlaces: 2 },
      { message: `${label} debe ser un número con máximo 2 decimales` },
    ),
    Min(0, { message: `${label} no puede ser negativa` }),
    Max(MAX_TARIFF, {
      message: `${label} no puede superar ${MAX_TARIFF_LABEL}`,
    }),
  );

const CapacityValue = (label: string) =>
  applyDecorators(
    IsInt({ message: `${label} debe ser un número entero` }),
    Min(0, { message: `${label} no puede ser negativa` }),
    Max(MAX_CAPACITY, {
      message: `${label} no puede superar ${MAX_CAPACITY_LABEL}`,
    }),
  );

const TimeValue = (label: string) =>
  applyDecorators(
    Matches(TIME_PATTERN, {
      message: `${label} debe tener el formato HH:MM o HH:MM:SS`,
    }),
  );

export class ActualizarTarifasDto {
  @TariffValue('La tarifa diurna de carros')
  carroDiurna!: number;

  @TariffValue('La tarifa nocturna de carros')
  carroNocturna!: number;

  @TariffValue('La tarifa diurna de motos')
  motoDiurna!: number;

  @TariffValue('La tarifa nocturna de motos')
  motoNocturna!: number;
}

export class ActualizarFranjasDto {
  @TimeValue('La hora de inicio de la franja diurna')
  diurnaInicio!: string;

  @TimeValue('La hora de fin de la franja diurna')
  diurnaFin!: string;

  @TimeValue('La hora de inicio de la franja nocturna')
  nocturnaInicio!: string;

  @TimeValue('La hora de fin de la franja nocturna')
  nocturnaFin!: string;
}

export class ActualizarCuposDto {
  @CapacityValue('La capacidad de carros')
  capacidadCarros!: number;

  @CapacityValue('La capacidad de motos')
  capacidadMotos!: number;
}

/**
 * Actualización atómica de tarifas, franjas, cupos y umbral de la sede.
 * Evita guardados parciales cuando el administrador modifica varias secciones.
 */
export class ActualizarConfiguracionDto {
  @TariffValue('La tarifa diurna de carros')
  carroDiurna!: number;

  @TariffValue('La tarifa nocturna de carros')
  carroNocturna!: number;

  @TariffValue('La tarifa diurna de motos')
  motoDiurna!: number;

  @TariffValue('La tarifa nocturna de motos')
  motoNocturna!: number;

  @TimeValue('La hora de inicio de la franja diurna')
  diurnaInicio!: string;

  @TimeValue('La hora de fin de la franja diurna')
  diurnaFin!: string;

  @TimeValue('La hora de inicio de la franja nocturna')
  nocturnaInicio!: string;

  @TimeValue('La hora de fin de la franja nocturna')
  nocturnaFin!: string;

  @CapacityValue('La capacidad de carros')
  capacidadCarros!: number;

  @CapacityValue('La capacidad de motos')
  capacidadMotos!: number;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message:
        'El umbral de confianza debe ser un número con máximo 2 decimales',
    },
  )
  @Min(0, { message: 'El umbral de confianza debe estar entre 0 y 100' })
  @Max(100, { message: 'El umbral de confianza debe estar entre 0 y 100' })
  umbralConfianza!: number;
}
