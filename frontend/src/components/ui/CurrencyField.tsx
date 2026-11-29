import { useId } from 'react'
import type { ChangeEvent } from 'react'
import { cx } from '../../lib/cx'
import { formatCop, parseCop } from '../../lib/currency'

export type CurrencyFieldProps = {
  label: string
  value: number
  onChange: (value: number) => void
  error?: string
  disabled?: boolean
  inputClassName?: string
  /** Muestra la etiqueta encima del campo; por defecto queda solo para lectores de pantalla. */
  labelVisible?: boolean
}

export function CurrencyField({
  label,
  value,
  onChange,
  error,
  disabled,
  inputClassName,
  labelVisible = false,
}: CurrencyFieldProps) {
  const inputId = useId()
  const errorId = error ? `${inputId}-error` : undefined

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    onChange(parseCop(event.target.value))
  }

  return (
    <div className="flex w-full flex-col gap-1">
      <label
        htmlFor={inputId}
        className={
          labelVisible
            ? 'text-xs leading-4 font-semibold tracking-[0.6px] text-ink-muted uppercase'
            : 'sr-only'
        }
      >
        {label}
      </label>
      <div
        className={cx(
          'flex h-9 w-full items-center gap-1.5 rounded-control border bg-surface px-2.5',
          error ? 'border-feedback-error-line' : 'border-line-strong',
          disabled ? 'opacity-70' : undefined,
          inputClassName,
        )}
      >
        <span aria-hidden="true" className="text-sm text-ink-muted">
          $
        </span>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={formatCop(value)}
          onChange={handleChange}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className="h-full w-full min-w-0 border-0 bg-transparent text-sm text-ink focus:outline-none disabled:cursor-not-allowed"
        />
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