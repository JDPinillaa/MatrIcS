import type { FormEvent } from 'react'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextField } from '../ui/TextField'

type CashierSearchFormProps = {
  plate: string
  onPlateChange: (value: string) => void
  onSubmit: () => void
  isSearching: boolean
  error: string | null
}

/**
 * Presentational search form. It never calls the API: the page/hook owns the
 * request, so this component can be tested and reused in isolation.
 *
 * The error lives outside the input/button row on purpose: the button keeps
 * aligned with the plate field even after a failed search.
 */
export function CashierSearchForm({
  plate,
  onPlateChange,
  onSubmit,
  isSearching,
  error,
}: CashierSearchFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <Card>
      <form
        aria-label="Consulta de cobro pendiente"
        onSubmit={handleSubmit}
        className="flex flex-col gap-3"
      >
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <TextField
            label="Placa del vehículo"
            value={plate}
            onChange={(event) => onPlateChange(event.target.value)}
            placeholder="ABC123"
            maxLength={6}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            error={error ?? undefined}
            hideErrorText
            aria-describedby={error ? 'cashier-plate-error' : undefined}
          />
          <Button type="submit" disabled={isSearching} className="h-12">
            {isSearching ? 'Buscando…' : 'Buscar cobro'}
          </Button>
        </div>

        {error ? (
          <p
            id="cashier-plate-error"
            role="alert"
            className="flex items-start gap-2 text-xs font-medium text-feedback-error"
          >
            <span aria-hidden="true" className="mt-0.5">
              ⚠
            </span>
            {error}
          </p>
        ) : null}
      </form>
    </Card>
  )
}
