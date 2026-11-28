import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  getSiteSettings,
  updateConfiguration,
} from '../api/site-settings-api'
import type { SiteSettingsDto, VehicleType } from '../api/types'
import { useToast } from '../components/feedback/toast-context'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { CurrencyField } from '../components/ui/CurrencyField'
import { NumberStepper } from '../components/ui/NumberStepper'
import { PageHeader } from '../components/ui/PageHeader'
import { TimeField } from '../components/ui/TimeField'
import { ApiError, isApiError } from '../lib/api-error'

const DEFAULT_SEDE_ID = 1
const MAX_CAPACITY = 1_000_000

const TARIFF_HELP = [
  'La tarifa diurna siempre debe ser mayor que la nocturna.',
  'Use $0 en ambas franjas para eximir un tipo de vehículo.',
  'Los cambios aplican solo a los cobros generados después de guardar.',
] as const

type TariffForm = {
  carroDiurna: number
  carroNocturna: number
  motoDiurna: number
  motoNocturna: number
}

type BandForm = {
  diurnaInicio: string
  diurnaFin: string
  nocturnaInicio: string
  nocturnaFin: string
}

type CapacityForm = {
  capacidadCarros: number
  capacidadMotos: number
}

type SettingsForm = {
  tariffs: TariffForm
  bands: BandForm
  capacities: CapacityForm
  threshold: number
}

type SectionErrors = {
  tariffs?: string
  bands?: string
  capacities?: string
  threshold?: string
  general?: string
}

type TariffFieldErrors = {
  carroNocturna?: string
  motoNocturna?: string
}

type DirtySections = {
  tariffs: boolean
  bands: boolean
  capacities: boolean
  threshold: boolean
}

function createDefaultForm(): SettingsForm {
  return {
    tariffs: {
      carroDiurna: 4000,
      carroNocturna: 2500,
      motoDiurna: 0,
      motoNocturna: 0,
    },
    bands: {
      diurnaInicio: '06:00',
      diurnaFin: '18:00',
      nocturnaInicio: '18:00',
      nocturnaFin: '06:00',
    },
    capacities: {
      capacidadCarros: 50,
      capacidadMotos: 30,
    },
    threshold: 80,
  }
}

function toTimeInput(value: string): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(value)
  if (!match) {
    return '00:00'
  }
  return `${match[1].padStart(2, '0')}:${match[2]}`
}

function toForm(config: SiteSettingsDto): SettingsForm {
  const tarifas = config.tarifas ?? []
  const franjas = config.franjas ?? []
  const cupos = config.cupos ?? []

  const day = franjas.find((band) => band.nombre === 'DIURNA')
  const night = franjas.find((band) => band.nombre === 'NOCTURNA')

  const tariffValue = (tipo: VehicleType, franja: 'DIURNA' | 'NOCTURNA', fallback: number): number =>
    tarifas.find(
      (tariff) => tariff.tipoVehiculo === tipo && tariff.franja === franja,
    )?.valor ?? fallback

  const capacityValue = (tipo: VehicleType, fallback: number): number =>
    cupos.find((cupo) => cupo.tipoVehiculo === tipo)?.capacidadMaxima ?? fallback

  return {
    tariffs: {
      carroDiurna: tariffValue('CARRO', 'DIURNA', 4000),
      carroNocturna: tariffValue('CARRO', 'NOCTURNA', 2500),
      motoDiurna: tariffValue('MOTO', 'DIURNA', 0),
      motoNocturna: tariffValue('MOTO', 'NOCTURNA', 0),
    },
    bands: {
      diurnaInicio: day ? toTimeInput(day.horaInicio) : '06:00',
      diurnaFin: day ? toTimeInput(day.horaFin) : '18:00',
      nocturnaInicio: night ? toTimeInput(night.horaInicio) : '18:00',
      nocturnaFin: night ? toTimeInput(night.horaFin) : '06:00',
    },
    capacities: {
      capacidadCarros: capacityValue('CARRO', 50),
      capacidadMotos: capacityValue('MOTO', 30),
    },
    threshold:
      typeof config.umbralConfianza === 'number' ? config.umbralConfianza : 80,
  }
}

function sameTariffs(left: TariffForm, right: TariffForm): boolean {
  return (
    left.carroDiurna === right.carroDiurna &&
    left.carroNocturna === right.carroNocturna &&
    left.motoDiurna === right.motoDiurna &&
    left.motoNocturna === right.motoNocturna
  )
}

function sameBands(left: BandForm, right: BandForm): boolean {
  return (
    left.diurnaInicio === right.diurnaInicio &&
    left.diurnaFin === right.diurnaFin &&
    left.nocturnaInicio === right.nocturnaInicio &&
    left.nocturnaFin === right.nocturnaFin
  )
}

function sameCapacities(left: CapacityForm, right: CapacityForm): boolean {
  return (
    left.capacidadCarros === right.capacidadCarros &&
    left.capacidadMotos === right.capacidadMotos
  )
}

const NIGHT_TARIFF_ERROR = 'La tarifa nocturna debe ser menor que la diurna.'

function getTariffFieldErrors(tariffs: TariffForm): TariffFieldErrors {
  const errors: TariffFieldErrors = {}

  const carroExempt = tariffs.carroDiurna === 0 && tariffs.carroNocturna === 0
  if (!carroExempt && tariffs.carroNocturna >= tariffs.carroDiurna) {
    errors.carroNocturna = NIGHT_TARIFF_ERROR
  }

  const motoExempt = tariffs.motoDiurna === 0 && tariffs.motoNocturna === 0
  if (!motoExempt && tariffs.motoNocturna >= tariffs.motoDiurna) {
    errors.motoNocturna = NIGHT_TARIFF_ERROR
  }

  return errors
}

function validateTariffs(tariffs: TariffForm): string | null {
  const values = [
    tariffs.carroDiurna,
    tariffs.carroNocturna,
    tariffs.motoDiurna,
    tariffs.motoNocturna,
  ]

  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    return 'Las tarifas deben ser valores numéricos mayores o iguales a 0.'
  }

  return null
}

function validateBands(bands: BandForm): string | null {
  if (
    !bands.diurnaInicio ||
    !bands.diurnaFin ||
    !bands.nocturnaInicio ||
    !bands.nocturnaFin
  ) {
    return 'Completa la hora de inicio y fin de ambas franjas.'
  }

  if (bands.diurnaInicio === bands.diurnaFin) {
    return 'La franja diurna debe tener una hora de inicio y fin distintas.'
  }

  if (
    bands.diurnaFin !== bands.nocturnaInicio ||
    bands.nocturnaFin !== bands.diurnaInicio
  ) {
    return 'Las franjas diurna y nocturna deben ser contiguas, sin huecos ni solapamientos.'
  }

  return null
}

function validateCapacities(
  capacities: CapacityForm,
  ocupados: { carros: number; motos: number },
): string | null {
  if (
    !Number.isInteger(capacities.capacidadCarros) ||
    capacities.capacidadCarros < 0
  ) {
    return 'La capacidad de carros debe ser un número entero mayor o igual a 0.'
  }

  if (
    !Number.isInteger(capacities.capacidadMotos) ||
    capacities.capacidadMotos < 0
  ) {
    return 'La capacidad de motos debe ser un número entero mayor o igual a 0.'
  }

  if (capacities.capacidadCarros > MAX_CAPACITY) {
    return `La capacidad de carros no puede superar ${MAX_CAPACITY.toLocaleString('es-CO')}.`
  }

  if (capacities.capacidadMotos > MAX_CAPACITY) {
    return `La capacidad de motos no puede superar ${MAX_CAPACITY.toLocaleString('es-CO')}.`
  }

  if (capacities.capacidadCarros < ocupados.carros) {
    return `La capacidad de carros no puede ser menor que los cupos ocupados actualmente (${ocupados.carros}).`
  }

  if (capacities.capacidadMotos < ocupados.motos) {
    return `La capacidad de motos no puede ser menor que los cupos ocupados actualmente (${ocupados.motos}).`
  }

  return null
}

function validateForm(
  form: SettingsForm,
  ocupados: { carros: number; motos: number },
): SectionErrors {
  const errors: SectionErrors = {}
  const tariffError = validateTariffs(form.tariffs)
  const bandError = validateBands(form.bands)
  const capacityError = validateCapacities(form.capacities, ocupados)

  if (tariffError) {
    errors.tariffs = tariffError
  }
  if (bandError) {
    errors.bands = bandError
  }
  if (capacityError) {
    errors.capacities = capacityError
  }

  return errors
}

function getErrorCode(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) {
    return undefined
  }
  const payload = error.payload
  if (typeof payload !== 'object' || payload === null) {
    return undefined
  }
  const code = (payload as { code?: unknown }).code
  return typeof code === 'string' ? code : undefined
}

function sectionForError(code: string | undefined): keyof SectionErrors {
  switch (code) {
    case 'TARIFF_NIGHT_NOT_LOWER':
      return 'tariffs'
    case 'INVALID_TIME_BANDS':
      return 'bands'
    case 'CAPACITY_BELOW_OCCUPIED':
    case 'CAPACITY_LIMIT_EXCEEDED':
      return 'capacities'
    case 'INVALID_CONFIDENCE_RANGE':
      return 'threshold'
    default:
      return 'general'
  }
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return 0
  }
  return Math.min(24 * 60, Math.max(0, hours * 60 + minutes))
}

function TimeBandBar({ bands }: { bands: BandForm }) {
  const dayStart = timeToMinutes(bands.diurnaInicio)
  const dayEnd = timeToMinutes(bands.diurnaFin)
  const segments: Array<[number, number]> =
    dayStart === dayEnd
      ? []
      : dayStart < dayEnd
        ? [[dayStart, dayEnd]]
        : [
            [dayStart, 24 * 60],
            [0, dayEnd],
          ]

  return (
    <div>
      <div className="relative h-3 overflow-hidden rounded-full bg-ink/70">
        {segments.map(([start, end]) => (
          <div
            key={`${start}-${end}`}
            className="absolute inset-y-0 bg-[#e5e5e2]"
            style={{
              left: `${(start / (24 * 60)) * 100}%`,
              width: `${((end - start) / (24 * 60)) * 100}%`,
            }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] leading-4 text-ink-muted">
        <span>00</span>
        <span>06</span>
        <span>12</span>
        <span>18</span>
        <span>24</span>
      </div>
    </div>
  )
}

type CapacityRowProps = {
  tipo: string
  label: string
  capacidad: number
  ocupados: number
  onChange: (value: number) => void
  disabled: boolean
}

function CapacityRow({
  tipo,
  label,
  capacidad,
  ocupados,
  onChange,
  disabled,
}: CapacityRowProps) {
  const disponibles = Math.max(0, capacidad - ocupados)
  const percentage =
    capacidad > 0 ? Math.min(100, (ocupados / capacidad) * 100) : 0

  return (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="flex items-center gap-3">
        <span className="w-12 text-sm font-semibold text-ink">{tipo}</span>
        <span className="text-[11px] leading-4 font-semibold tracking-[0.6px] text-ink-muted uppercase">
          Capacidad máxima
        </span>
        <NumberStepper
          label={label}
          value={capacidad}
          onChange={onChange}
          disabled={disabled}
        />
      </div>

      <div className="w-full sm:max-w-[320px]">
        <p className="text-xs leading-4 text-ink-muted">
          {ocupados} de {capacidad} ocupados · {disponibles} disponibles
        </p>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
          <div
            className="h-full rounded-full bg-ink transition-all"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  )
}

export function AdministrationPage() {
  const notify = useToast()

  const [config, setConfig] = useState<SiteSettingsDto | null>(null)
  const [form, setForm] = useState<SettingsForm>(() => createDefaultForm())
  const [saved, setSaved] = useState<SettingsForm>(() => createDefaultForm())
  const [errors, setErrors] = useState<SectionErrors>({})
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const loadSettings = useCallback(async (signal?: AbortSignal): Promise<void> => {
    try {
      const data = await getSiteSettings(DEFAULT_SEDE_ID, signal)
      if (signal?.aborted) {
        return
      }
      const next = toForm(data)
      setConfig(data)
      setForm(next)
      setSaved(next)
      setErrors({})
      setLoadError(null)
    } catch (error) {
      if (signal?.aborted) {
        return
      }
      if (error instanceof ApiError && error.kind === 'aborted') {
        return
      }
      setConfig(null)
      setLoadError(
        isApiError(error)
          ? error.userMessage
          : 'No se pudo cargar la configuración de la sede.',
      )
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    // `loadSettings` is async: every state update happens after the first await.
    // oxlint-disable-next-line react/set-state-in-effect
    void loadSettings(controller.signal)
    return () => controller.abort()
  }, [loadSettings])

  const dirty = useMemo<DirtySections>(
    () => ({
      tariffs: !sameTariffs(form.tariffs, saved.tariffs),
      bands: !sameBands(form.bands, saved.bands),
      capacities: !sameCapacities(form.capacities, saved.capacities),
      threshold: form.threshold !== saved.threshold,
    }),
    [form, saved],
  )

  const isDirty =
    dirty.tariffs || dirty.bands || dirty.capacities || dirty.threshold

  const carrosOcupados =
    config?.cupos?.find((cupo) => cupo.tipoVehiculo === 'CARRO')?.ocupados ?? 0
  const motosOcupados =
    config?.cupos?.find((cupo) => cupo.tipoVehiculo === 'MOTO')?.ocupados ?? 0

  const motoExempt =
    form.tariffs.motoDiurna === 0 && form.tariffs.motoNocturna === 0

  const tariffFieldErrors = useMemo(
    () => getTariffFieldErrors(form.tariffs),
    [form.tariffs],
  )
  const hasTariffErrors = Boolean(
    tariffFieldErrors.carroNocturna || tariffFieldErrors.motoNocturna,
  )

  const updateTariff = (key: keyof TariffForm, value: number): void => {
    const nextMotoDiurna =
      key === 'motoDiurna' ? value : form.tariffs.motoDiurna
    const nextMotoNocturna =
      key === 'motoNocturna' ? value : form.tariffs.motoNocturna
    const motosWereExempt =
      form.tariffs.motoDiurna === 0 && form.tariffs.motoNocturna === 0
    const motosNowCharged = nextMotoDiurna > 0 || nextMotoNocturna > 0

    setForm((current) => ({
      ...current,
      tariffs: { ...current.tariffs, [key]: value },
    }))
    setErrors((current) =>
      current.tariffs ? { ...current, tariffs: undefined } : current,
    )

    if (motosWereExempt && motosNowCharged) {
      notify({
        title: 'Tarifa de motos activada',
        description:
          'Las motos estaban exentas. Con un valor mayor a $0 se les empezará a cobrar según la franja.',
        variant: 'warning',
      })
    }
  }

  const handleDiscard = (): void => {
    setForm(saved)
    setErrors({})
  }

  const handleSave = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault()

    if (!config || !isDirty || isSaving || hasTariffErrors) {
      return
    }

    const ocupados = { carros: carrosOcupados, motos: motosOcupados }
    const nextErrors = validateForm(form, ocupados)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      notify({
        title: 'Revisa la configuración',
        description: 'Hay datos que debes revisar.',
        variant: 'error',
      })
      return
    }

    setErrors({})
    setIsSaving(true)

    try {
      // Una única petición: el backend valida y guarda todo en una transacción.
      const latest = await updateConfiguration(DEFAULT_SEDE_ID, {
        ...form.tariffs,
        ...form.bands,
        ...form.capacities,
        umbralConfianza: form.threshold,
      })

      const next = toForm(latest)
      setConfig(latest)
      setForm(next)
      setSaved(next)
      notify({
        title: 'Configuración guardada',
        description: 'Las tarifas, franjas, cupos y umbral quedaron actualizados.',
        variant: 'success',
      })
    } catch (error) {
      if (error instanceof ApiError && error.kind === 'aborted') {
        return
      }

      const message = isApiError(error)
        ? error.userMessage
        : 'No se pudo guardar la configuración.'
      const section = sectionForError(getErrorCode(error))

      setErrors((current) => ({ ...current, [section]: message }))

      notify({
        title: 'No se pudo guardar la configuración',
        description: message,
        variant: 'error',
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
        <PageHeader
          title="Administración de tarifas y cupos"
          description="Configuración de tarifas, franjas horarias y cupos por sede."
        />
        <Card className="p-[25px]">
          <p className="text-sm text-ink-muted">
            Cargando configuración de la sede…
          </p>
        </Card>
      </div>
    )
  }

  if (!config) {
    return (
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
        <PageHeader
          title="Administración de tarifas y cupos"
          description="Configuración de tarifas, franjas horarias y cupos por sede."
        />
        <Card className="flex flex-col gap-4 p-[25px]">
          <p role="alert" className="text-sm text-feedback-error">
            {loadError ?? 'No se pudo cargar la configuración de la sede.'}
          </p>
          <div>
            <Button
              onClick={() => {
                setIsLoading(true)
                void loadSettings()
              }}
            >
              Reintentar
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 pb-28">
      <PageHeader
        title="Administración de tarifas y cupos"
        description="Configuración de tarifas, franjas horarias y cupos por sede."
        actions={
          <div className="flex items-center gap-3">
            <label
              htmlFor="sede-select"
              className="text-[11px] leading-4 font-semibold tracking-[0.6px] text-ink-muted uppercase"
            >
              Sede
            </label>
            <select
              id="sede-select"
              defaultValue={DEFAULT_SEDE_ID}
              className="h-9 rounded-control border border-line-strong bg-surface px-3 text-sm text-ink"
            >
              <option value={DEFAULT_SEDE_ID}>{config.nombreSede}</option>
            </select>
          </div>
        }
      />

      <form
        id="settings-form"
        noValidate
        onSubmit={handleSave}
        className="flex flex-col gap-6"
      >
        <Card className="flex flex-col gap-5 p-[25px]">
          <CardHeader
            title="Tarifas por tipo de vehículo"
            description="Cobro único por franja. La permanencia no modifica el valor."
          />

          <div className="overflow-x-auto rounded-control border border-line">
            <table className="w-full min-w-[520px] border-collapse text-sm">
              <thead>
                <tr className="bg-surface-muted text-left text-[11px] leading-4 font-semibold tracking-[0.6px] text-ink-muted uppercase">
                  <th className="px-4 py-3 font-semibold">Tipo</th>
                  <th className="px-4 py-3 font-semibold">Tarifa diurna</th>
                  <th className="px-4 py-3 font-semibold">Tarifa nocturna</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-line">
                  <td className="px-4 py-3 align-top font-semibold text-ink">Carro</td>
                  <td className="px-4 py-3 align-top">
                    <CurrencyField
                      label="Tarifa diurna carro"
                      value={form.tariffs.carroDiurna}
                      onChange={(value) => updateTariff('carroDiurna', value)}
                      disabled={isSaving}
                      inputClassName="max-w-[150px]"
                    />
                  </td>
                  <td className="px-4 py-3 align-top">
                    <CurrencyField
                      label="Tarifa nocturna carro"
                      value={form.tariffs.carroNocturna}
                      onChange={(value) => updateTariff('carroNocturna', value)}
                      error={tariffFieldErrors.carroNocturna}
                      disabled={isSaving}
                      inputClassName="max-w-[150px]"
                    />
                  </td>
                </tr>
                <tr className="border-t border-line">
                  <td className="px-4 py-3 align-top font-semibold text-ink">
                    <span className="flex items-center gap-2">
                      Moto
                      {motoExempt ? (
                        <span className="rounded-full bg-surface-sunken px-2 py-0.5 text-[11px] leading-4 font-semibold text-ink-muted">
                          Exenta
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <CurrencyField
                      label="Tarifa diurna moto"
                      value={form.tariffs.motoDiurna}
                      onChange={(value) => updateTariff('motoDiurna', value)}
                      disabled={isSaving}
                      inputClassName="max-w-[150px]"
                    />
                  </td>
                  <td className="px-4 py-3 align-top">
                    <CurrencyField
                      label="Tarifa nocturna moto"
                      value={form.tariffs.motoNocturna}
                      onChange={(value) => updateTariff('motoNocturna', value)}
                      error={tariffFieldErrors.motoNocturna}
                      disabled={isSaving}
                      inputClassName="max-w-[150px]"
                    />
                  </td>
                </tr>
                {!motoExempt ? (
                  <tr className="border-t border-line">
                    <td colSpan={3} className="bg-feedback-alert-soft px-4 py-3">
                      <p
                        role="status"
                        className="flex items-start gap-2 text-xs leading-4 font-medium text-feedback-alert"
                      >
                        <img
                          src="/icons/alert-triangle.svg"
                          alt=""
                          className="mt-0.5 h-4 w-4 shrink-0"
                        />
                        <span>
                          Las motos están exentas de cobro. Con una tarifa
                          mayor a $0 se les empezará a cobrar según la franja.
                        </span>
                      </p>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          {errors.tariffs ? (
            <p
              role="alert"
              className="rounded-control border border-feedback-error-line bg-feedback-error-soft px-3 py-2 text-xs font-medium text-feedback-error"
            >
              {errors.tariffs}
            </p>
          ) : null}

          <ul className="flex flex-col gap-2 text-xs leading-4 text-ink-muted">
            {TARIFF_HELP.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <img
                  src="/icons/info-muted.svg"
                  alt=""
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col gap-5 p-[25px]">
          <CardHeader
            title="Franjas horarias"
            description="Definen qué tarifa se aplica en el momento del cobro."
          />

          <TimeBandBar bands={form.bands} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <p className="text-[11px] leading-4 font-semibold tracking-[0.6px] text-ink-muted uppercase">
                Diurna
              </p>
              <div className="flex items-center gap-2">
                <TimeField
                  label="Inicio franja diurna"
                  value={form.bands.diurnaInicio}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      bands: { ...current.bands, diurnaInicio: value },
                    }))
                  }
                  disabled={isSaving}
                />
                <span className="text-ink-muted">–</span>
                <TimeField
                  label="Fin franja diurna"
                  value={form.bands.diurnaFin}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      bands: { ...current.bands, diurnaFin: value },
                    }))
                  }
                  disabled={isSaving}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-[11px] leading-4 font-semibold tracking-[0.6px] text-ink-muted uppercase">
                Nocturna
              </p>
              <div className="flex items-center gap-2">
                <TimeField
                  label="Inicio franja nocturna"
                  value={form.bands.nocturnaInicio}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      bands: { ...current.bands, nocturnaInicio: value },
                    }))
                  }
                  disabled={isSaving}
                />
                <span className="text-ink-muted">–</span>
                <TimeField
                  label="Fin franja nocturna"
                  value={form.bands.nocturnaFin}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      bands: { ...current.bands, nocturnaFin: value },
                    }))
                  }
                  disabled={isSaving}
                />
              </div>
            </div>
          </div>

          {errors.bands ? (
            <p
              role="alert"
              className="rounded-control border border-feedback-error-line bg-feedback-error-soft px-3 py-2 text-xs font-medium text-feedback-error"
            >
              {errors.bands}
            </p>
          ) : null}

          <p className="text-xs leading-4 text-ink-muted">
            La franja nocturna cruza la medianoche.
          </p>
        </Card>

        <Card className="flex flex-col gap-5 p-[25px]">
          <CardHeader
            title="Cupos por tipo de vehículo"
            description="Capacidad máxima y ocupación actual de la sede."
          />

          <div className="flex flex-col divide-y divide-line">
            <CapacityRow
              tipo="Carro"
              label="Capacidad máxima carros"
              capacidad={form.capacities.capacidadCarros}
              ocupados={carrosOcupados}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  capacities: {
                    ...current.capacities,
                    capacidadCarros: value,
                  },
                }))
              }
              disabled={isSaving}
            />
            <CapacityRow
              tipo="Moto"
              label="Capacidad máxima motos"
              capacidad={form.capacities.capacidadMotos}
              ocupados={motosOcupados}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  capacities: {
                    ...current.capacities,
                    capacidadMotos: value,
                  },
                }))
              }
              disabled={isSaving}
            />
          </div>

          {errors.capacities ? (
            <p
              role="alert"
              className="rounded-control border border-feedback-error-line bg-feedback-error-soft px-3 py-2 text-xs font-medium text-feedback-error"
            >
              {errors.capacities}
            </p>
          ) : null}
        </Card>

        <Card className="flex flex-col gap-5 p-[25px]">
          <CardHeader
            title="Reconocimiento de placas"
            description="Controla cuando el ingreso necesita intervención del operador."
          />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="umbral-confianza-range"
                className="text-[11px] leading-4 font-semibold tracking-[0.6px] text-ink-muted uppercase"
              >
                Umbral de confianza
              </label>
              <span className="text-sm leading-5 font-semibold text-ink">
                {form.threshold}%
              </span>
            </div>

            <div className="relative flex h-6 w-full items-center">
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-ink transition-all"
                  style={{ width: `${form.threshold}%` }}
                />
              </div>
              <input
                id="umbral-confianza-range"
                type="range"
                min={0}
                max={100}
                step={1}
                value={form.threshold}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    threshold: Number(event.target.value),
                  }))
                }
                disabled={isSaving}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute size-4 -translate-x-1/2 rounded-full border-2 border-white bg-ink"
                style={{ left: `${form.threshold}%` }}
              />
            </div>
          </div>

          {errors.threshold ? (
            <p
              role="alert"
              className="rounded-control border border-feedback-error-line bg-feedback-error-soft px-3 py-2 text-xs font-medium text-feedback-error"
            >
              {errors.threshold}
            </p>
          ) : null}

          <p className="text-xs leading-4 text-ink-muted">
            Si la confianza de la lectura es menor, se exige validación manual
            del operador.
          </p>
        </Card>

        {errors.general ? (
          <p
            role="alert"
            className="rounded-control border border-feedback-error-line bg-feedback-error-soft px-3 py-2 text-xs font-medium text-feedback-error"
          >
            {errors.general}
          </p>
        ) : null}
      </form>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-6 py-4 sm:px-8">
          <div className="flex items-center gap-2">
            <img
              src={
                hasTariffErrors || isDirty
                  ? '/icons/alert-triangle.svg'
                  : '/icons/check-circle.svg'
              }
              alt=""
              className="h-4 w-4 shrink-0"
            />
            <span
              className={
                hasTariffErrors || isDirty
                  ? 'text-sm font-medium text-ink'
                  : 'text-sm text-ink-muted'
              }
            >
              {hasTariffErrors
                ? 'Revisa las tarifas marcadas'
                : isDirty
                  ? 'Cambios sin guardar'
                  : 'Configuración sincronizada'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleDiscard}
              disabled={!isDirty || isSaving}
            >
              Descartar
            </Button>
            <Button
              type="submit"
              form="settings-form"
              disabled={!isDirty || isSaving || hasTariffErrors}
            >
              {isSaving ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
