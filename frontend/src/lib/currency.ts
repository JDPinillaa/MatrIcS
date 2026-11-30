const COP_FORMATTER = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0,
})

/** Formatea un valor entero en pesos colombianos, p. ej. 10000 → "10.000". */
export function formatCop(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0
  return COP_FORMATTER.format(safe)
}

/** Convierte el texto del input en un entero >= 0. */
export function parseCop(value: string): number {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 0) {
    return 0
  }
  const parsed = Number.parseInt(digits, 10)
  return Number.isFinite(parsed) ? parsed : 0
}
