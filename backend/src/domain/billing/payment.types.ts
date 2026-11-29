/**
 * Medios de pago registrables por la caja.
 * En el MVP no hay integración con pasarela: Datáfono y QR Bre-B se registran
 * igual que Efectivo, dejando constancia del método elegido por el operador.
 * Debe coincidir con la restricción `ck_pagos_metodo` de `database/init/01-schema.sql`.
 */
export const PAYMENT_METHODS = ['EFECTIVO', 'DATAFONO', 'QR_BRE_B'] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/**
 * Transacción de dinero registrada en la tabla `pagos`.
 * `llaveIdempotencia` es única a nivel de base de datos, igual que `cobroId`.
 */
export interface PagoRecord {
  id: number;
  cobroId: number;
  usuarioId: number;
  monto: number;
  metodo: PaymentMethod;
  llaveIdempotencia: string;
  pagadoEn: string;
}

/**
 * Datos para registrar un pago. El monto NO viaja desde el cliente:
 * la base de datos toma `cobros.valor_aplicado`, que es la tarifa histórica
 * liquidada al momento del ingreso (RN-07).
 */
export interface RegistrarPagoInput {
  cobroId: number;
  usuarioId: number;
  metodo: PaymentMethod;
  llaveIdempotencia: string;
  pagadoEn: Date;
}
