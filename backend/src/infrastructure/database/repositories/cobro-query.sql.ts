/**
 * Proyección y joins compartidos por las consultas de cobros.
 * Evita que la caja (HU-06) y las consultas históricas (HU-08) diverjan.
 */
export const COBRO_SELECT_FIELDS = `
  c.id,
  c.sede_id,
  c.placa,
  tv.codigo AS tipo_vehiculo,
  TO_CHAR(c.fecha_dia_operativo, 'YYYY-MM-DD') AS fecha_dia_operativo,
  c.franja_aplicada,
  c.valor_aplicado,
  c.estado,
  c.generado_en,
  p.pagado_en,
  p.metodo AS metodo_pago`;

export const COBRO_FROM_JOINS = `
  FROM cobros c
  INNER JOIN tipos_vehiculo tv ON tv.id = c.tipo_vehiculo_id
  LEFT JOIN pagos p ON p.cobro_id = c.id`;
