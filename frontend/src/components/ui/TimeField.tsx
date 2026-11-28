import { useId, useState } from 'react'
import type { ChangeEvent } from 'react'
import { cx } from '../../lib/cx'

export type TimeFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

/** Mantiene solo dígitos y agrega los dos puntos: "1800" → "18:00". */
function maskTime(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) {
    return digits
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`
}

/** Convierte un borrador parcial ("6", "18", "630", "180") en HH:MM válido. */
function normalizeTime(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')

  if (digits.length === 0) {
    return null
  }
  if (digits.length === 1) {
    return `0${digits}:00`
  }
  if (digits.length === 2) {
    return `${digits}:00`
  }
  if (digits.length === 3) {
    const candidates = [
      `0${digits[0]}:${digits.slice(1)}`,
      `${digits.slice(0, 2)}:${digits[2]}0`,
    ]
    return candidates.find((candidate) => TIME_PATTERN.test(candidate)) ?? null
  }

  const candidate = `${digits.slice(0, 2)}:${digits.slice(2)}`
  return TIME_PATTERN.test(candidate) ? candidate : null
}

/**
 * Campo de hora en formato 24 h (HH:MM), independiente del locale del sistema.
 * El selector nativo `type="time"` muestra AM/PM en es-CO y no permite fijar
 * el formato, por eso se usa una máscara de texto controlada.
 */
export function TimeField({
  label,
  value,
  onChange,
  error,
  disabled,
}: TimeFieldProps) {
  const inputId = useId()
  const errorId = error ? `${inputId}-error` : undefined
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const masked = maskTime(event.target.value)
    setDraft(masked)
    setIsEditing(true)
    if (TIME_PATTERN.test(masked)) {
      onChange(masked)
    }
  }

  const handleBlur = (): void => {
    const normalized = normalizeTime(draft)
    if (normalized) {
      onChange(normalized)
    }
    setIsEditing(false)
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <input
        id={inputId}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={5}
        placeholder="HH:MM"
        value={isEditing ? draft : value}
        onChange={handleChange}
        onBlur={handleBlur}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={cx(
          'h-9 w-full rounded-control border bg-surface px-2.5 text-sm text-ink focus:outline-none disabled:cursor-not-allowed',
          error ? 'border-feedback-error-line' : 'border-line-strong',
          disabled ? 'opacity-70' : undefined,
        )}
      />
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-feedback-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
