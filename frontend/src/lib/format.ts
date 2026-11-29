import { formatCop } from './currency'

const BOGOTA_TIME_ZONE = 'America/Bogota'

/** Reuses the COP formatter introduced by HU-02 so caja and administración match. */
export function formatCurrency(value: number): string {
  return `$ ${formatCop(value)}`
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  return date.toLocaleString('es-CO', {
    timeZone: BOGOTA_TIME_ZONE,
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

export function formatTime(isoString: string): string {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  return date.toLocaleTimeString('es-CO', {
    timeZone: BOGOTA_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
}

/** Duración legible entre el ingreso y el pago (o el instante actual si sigue pendiente). */
export function formatElapsed(
  startIso: string,
  endIso?: string | null,
  now: Date = new Date(),
): string {
  const start = new Date(startIso).getTime()
  const end = endIso ? new Date(endIso).getTime() : now.getTime()

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return '—'
  }

  const totalMinutes = Math.max(0, Math.floor((end - start) / 60_000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`
}

export function formatPassCutoff(isoString: string): string {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  const day = date.toLocaleDateString('es-CO', {
    timeZone: BOGOTA_TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  const time = date.toLocaleTimeString('es-CO', {
    timeZone: BOGOTA_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  return `${day} a las ${time}`
}
