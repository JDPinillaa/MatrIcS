import { useId, useState } from 'react'
import type { ChangeEvent } from 'react'
import { cx } from '../../lib/cx'

export type NumberStepperProps = {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  error?: string
  disabled?: boolean
}

export function NumberStepper({
  label,
  value,
  onChange,
  min = 0,
  max = 1_000_000,
  error,
  disabled,
}: NumberStepperProps) {
  const inputId = useId()
  const errorId = error ? `${inputId}-error` : undefined
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(String(value))

  const clamp = (next: number): number =>
    Math.min(max, Math.max(min, Math.trunc(next)))

  const display = isEditing ? draft : String(Number.isFinite(value) ? value : min)

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const raw = event.target.value
    const negative = raw.trim().startsWith('-')
    const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
    const sanitized =
      digits === '' ? (negative ? '-' : '') : `${negative ? '-' : ''}${digits}`

    setDraft(sanitized)
    setIsEditing(true)

    if (sanitized === '' || sanitized === '-') {
      onChange(min)
      return
    }

    const parsed = Number(sanitized)
    onChange(Number.isFinite(parsed) ? parsed : min)
  }

  const handleBlur = (): void => {
    setIsEditing(false)
  }

  const changeBy = (delta: number): void => {
    const next = clamp(value + delta)
    setDraft(String(next))
    setIsEditing(false)
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <div
        className={cx(
          'flex h-9 items-center overflow-hidden rounded-control border bg-surface',
          error ? 'border-feedback-error-line' : 'border-line-strong',
          disabled ? 'opacity-70' : undefined,
        )}
      >
        <button
          type="button"
          aria-label={`Disminuir ${label}`}
          onClick={() => changeBy(-1)}
          disabled={disabled || value <= min}
          className="flex h-full w-8 shrink-0 items-center justify-center text-base text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          −
        </button>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={String(max).length}
          value={display}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className="h-full w-16 min-w-0 border-x border-line bg-surface text-center text-sm text-ink focus:outline-none disabled:cursor-not-allowed"
        />
        <button
          type="button"
          aria-label={`Aumentar ${label}`}
          onClick={() => changeBy(1)}
          disabled={disabled || value >= max}
          className="flex h-full w-8 shrink-0 items-center justify-center text-base text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          +
        </button>
      </div>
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
