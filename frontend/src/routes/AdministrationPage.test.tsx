import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SiteSettingsDto } from '../api/types'
import { ToastProvider } from '../components/feedback/ToastProvider'
import { formatCop } from '../lib/currency'
import { AdministrationPage } from './AdministrationPage'

const SITE_SETTINGS: SiteSettingsDto = {
  sedeId: 1,
  nombreSede: 'Sede Principal',
  umbralConfianza: 80,
  tarifas: [
    { tipoVehiculo: 'CARRO', franja: 'DIURNA', valor: 4000 },
    { tipoVehiculo: 'CARRO', franja: 'NOCTURNA', valor: 2500 },
    { tipoVehiculo: 'MOTO', franja: 'DIURNA', valor: 0 },
    { tipoVehiculo: 'MOTO', franja: 'NOCTURNA', valor: 0 },
  ],
  franjas: [
    { nombre: 'DIURNA', horaInicio: '06:00:00', horaFin: '18:00:00' },
    { nombre: 'NOCTURNA', horaInicio: '18:00:00', horaFin: '06:00:00' },
  ],
  cupos: [
    {
      tipoVehiculo: 'CARRO',
      capacidadMaxima: 50,
      ocupados: 12,
      disponibles: 38,
    },
    {
      tipoVehiculo: 'MOTO',
      capacidadMaxima: 30,
      ocupados: 5,
      disponibles: 25,
    },
  ],
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function applyConfiguration(
  base: SiteSettingsDto,
  body: {
    carroDiurna: number
    carroNocturna: number
    motoDiurna: number
    motoNocturna: number
    diurnaInicio: string
    diurnaFin: string
    nocturnaInicio: string
    nocturnaFin: string
    capacidadCarros: number
    capacidadMotos: number
    umbralConfianza: number
  },
): SiteSettingsDto {
  const time = (value: string): string =>
    value.length === 5 ? `${value}:00` : value

  return {
    ...base,
    umbralConfianza: body.umbralConfianza,
    tarifas: [
      { tipoVehiculo: 'CARRO', franja: 'DIURNA', valor: body.carroDiurna },
      { tipoVehiculo: 'CARRO', franja: 'NOCTURNA', valor: body.carroNocturna },
      { tipoVehiculo: 'MOTO', franja: 'DIURNA', valor: body.motoDiurna },
      { tipoVehiculo: 'MOTO', franja: 'NOCTURNA', valor: body.motoNocturna },
    ],
    franjas: [
      {
        nombre: 'DIURNA',
        horaInicio: time(body.diurnaInicio),
        horaFin: time(body.diurnaFin),
      },
      {
        nombre: 'NOCTURNA',
        horaInicio: time(body.nocturnaInicio),
        horaFin: time(body.nocturnaFin),
      },
    ],
    cupos: [
      {
        tipoVehiculo: 'CARRO',
        capacidadMaxima: body.capacidadCarros,
        ocupados: 12,
        disponibles: Math.max(0, body.capacidadCarros - 12),
      },
      {
        tipoVehiculo: 'MOTO',
        capacidadMaxima: body.capacidadMotos,
        ocupados: 5,
        disponibles: Math.max(0, body.capacidadMotos - 5),
      },
    ],
  }
}

type FetchOptions = {
  failConfigurationWithRn02?: boolean
}

function resolveUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') {
    return input
  }
  if (input instanceof URL) {
    return input.toString()
  }
  return input.url
}

function createFetchMock(options: FetchOptions = {}) {
  return vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
    const url = resolveUrl(input)
    const method = init?.method ?? 'GET'
    const rawBody = typeof init?.body === 'string' ? init.body : undefined

    if (method === 'GET' && url.endsWith('/sedes/1/configuracion')) {
      return jsonResponse(SITE_SETTINGS)
    }

    if (method === 'PUT' && url.endsWith('/sedes/1/configuracion')) {
      if (options.failConfigurationWithRn02) {
        return jsonResponse(
          {
            statusCode: 400,
            error: 'Bad Request',
            code: 'TARIFF_NIGHT_NOT_LOWER',
            message:
              'La tarifa nocturna debe ser menor que la diurna.',
          },
          400,
        )
      }
      return jsonResponse(
        applyConfiguration(SITE_SETTINGS, JSON.parse(rawBody ?? '{}')),
      )
    }

    throw new Error(`Llamada no esperada: ${method} ${url}`)
  })
}

function renderPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AdministrationPage />
      </ToastProvider>
    </MemoryRouter>,
  )
}

function recordedCalls(fetchMock: ReturnType<typeof createFetchMock>) {
  return fetchMock.mock.calls.map(([input, init]) => ({
    url: resolveUrl(input),
    method: init?.method ?? 'GET',
    body:
      typeof init?.body === 'string'
        ? (JSON.parse(init.body) as unknown)
        : undefined,
  }))
}

describe('AdministrationPage — HU-02 Tarifas, franjas y cupos', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('Caso de Éxito HU-02: guarda tarifas y cupos en una sola petición y confirma sincronización', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    expect(
      await screen.findByText('Tarifas por tipo de vehículo'),
    ).toBeInTheDocument()
    expect(screen.getByText('Sede Principal')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Tarifa diurna carro'), {
      target: { value: '10000' },
    })
    fireEvent.change(screen.getByLabelText('Tarifa nocturna carro'), {
      target: { value: '7000' },
    })
    fireEvent.change(screen.getByLabelText('Capacidad máxima carros'), {
      target: { value: '40' },
    })
    fireEvent.change(screen.getByLabelText('Capacidad máxima motos'), {
      target: { value: '25' },
    })

    expect(screen.getByText('Cambios sin guardar')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: /guardar cambios/i }),
    )

    expect(
      await screen.findByText('Configuración guardada'),
    ).toBeInTheDocument()

    const puts = recordedCalls(fetchMock).filter(
      (call) => call.method === 'PUT',
    )

    expect(puts).toHaveLength(1)
    expect(puts[0]?.url.endsWith('/sedes/1/configuracion')).toBe(true)
    expect(puts[0]?.body).toEqual({
      carroDiurna: 10000,
      carroNocturna: 7000,
      motoDiurna: 0,
      motoNocturna: 0,
      diurnaInicio: '06:00',
      diurnaFin: '18:00',
      nocturnaInicio: '18:00',
      nocturnaFin: '06:00',
      capacidadCarros: 40,
      capacidadMotos: 25,
      umbralConfianza: 80,
    })

    expect(screen.getByText('Configuración sincronizada')).toBeInTheDocument()
  })

  it('permite guardar tarifas de carro en $0 como exención total', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    await screen.findByText('Tarifas por tipo de vehículo')

    fireEvent.change(screen.getByLabelText('Tarifa diurna carro'), {
      target: { value: '0' },
    })
    fireEvent.change(screen.getByLabelText('Tarifa nocturna carro'), {
      target: { value: '0' },
    })

    expect(
      screen.queryByText('La tarifa nocturna debe ser menor que la diurna.'),
    ).not.toBeInTheDocument()

    const saveButton = screen.getByRole('button', { name: /guardar cambios/i })
    expect(saveButton).toBeEnabled()

    await user.click(saveButton)

    expect(await screen.findByText('Configuración guardada')).toBeInTheDocument()

    const puts = recordedCalls(fetchMock).filter(
      (call) => call.method === 'PUT',
    )
    expect(puts[0]?.body).toMatchObject({
      carroDiurna: 0,
      carroNocturna: 0,
    })
  })

  it('alerta cuando se asigna una tarifa a las motos, que están exentas', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    renderPage()

    await screen.findByText('Tarifas por tipo de vehículo')

    fireEvent.change(screen.getByLabelText('Tarifa diurna moto'), {
      target: { value: '5000' },
    })

    expect(await screen.findByText('Tarifa de motos activada')).toBeInTheDocument()
    expect(
      screen.getByText(/Las motos están exentas de cobro/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /guardar cambios/i }),
    ).toBeEnabled()
  })

  it('bloquea una tarifa nocturna mayor o igual que la diurna y muestra el mensaje sin tecnicismos', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    renderPage()

    await screen.findByText('Tarifas por tipo de vehículo')

    fireEvent.change(screen.getByLabelText('Tarifa diurna carro'), {
      target: { value: '10000' },
    })
    fireEvent.change(screen.getByLabelText('Tarifa nocturna carro'), {
      target: { value: '11000' },
    })

    expect(
      await screen.findByText('La tarifa nocturna debe ser menor que la diurna.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /guardar cambios/i }),
    ).toBeDisabled()
    expect(screen.getByText('Revisa las tarifas marcadas')).toBeInTheDocument()
    expect(screen.queryByText(/RN-02|regla de negocio/i)).not.toBeInTheDocument()

    const puts = recordedCalls(fetchMock).filter(
      (call) => call.method === 'PUT',
    )
    expect(puts).toHaveLength(0)
    expect(screen.queryByText('Configuración guardada')).not.toBeInTheDocument()
  })

  it('muestra el mensaje devuelto por el backend y no confirma el guardado', async () => {
    const fetchMock = createFetchMock({ failConfigurationWithRn02: true })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    await screen.findByText('Tarifas por tipo de vehículo')

    fireEvent.change(screen.getByLabelText('Tarifa diurna moto'), {
      target: { value: '5000' },
    })
    fireEvent.change(screen.getByLabelText('Tarifa nocturna moto'), {
      target: { value: '3000' },
    })

    await user.click(
      screen.getByRole('button', { name: /guardar cambios/i }),
    )

    const alerts = await screen.findAllByRole('alert')
    expect(
      alerts.some((node) =>
        (node.textContent ?? '').includes(
          'La tarifa nocturna debe ser menor que la diurna.',
        ),
      ),
    ).toBe(true)
    expect(
      alerts.some((node) => /RN-02|regla de negocio/i.test(node.textContent ?? '')),
    ).toBe(false)
    expect(screen.queryByText('Configuración guardada')).not.toBeInTheDocument()
  })

  it('rechaza una capacidad negativa sin enviar cambios', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    await screen.findByText('Cupos por tipo de vehículo')

    fireEvent.change(screen.getByLabelText('Capacidad máxima carros'), {
      target: { value: '-5' },
    })

    await user.click(
      screen.getByRole('button', { name: /guardar cambios/i }),
    )

    expect(
      await screen.findByText(/capacidad de carros debe ser un número entero mayor o igual a 0/i),
    ).toBeInTheDocument()

    const puts = recordedCalls(fetchMock).filter(
      (call) => call.method === 'PUT',
    )
    expect(puts).toHaveLength(0)
  })

  it('muestra un mensaje legible cuando la capacidad supera el máximo', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    await screen.findByText('Cupos por tipo de vehículo')

    fireEvent.change(screen.getByLabelText('Capacidad máxima carros'), {
      target: { value: '2000000' },
    })

    await user.click(
      screen.getByRole('button', { name: /guardar cambios/i }),
    )

    expect(
      await screen.findByText(
        /La capacidad de carros no puede superar 1[.,]000[.,]000\./,
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/capacidadCarros/)).not.toBeInTheDocument()

    const puts = recordedCalls(fetchMock).filter(
      (call) => call.method === 'PUT',
    )
    expect(puts).toHaveLength(0)
  })

  it('rechaza franjas no contiguas (hueco entre diurna y nocturna)', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    await screen.findByText('Franjas horarias')

    fireEvent.change(screen.getByLabelText('Fin franja diurna'), {
      target: { value: '17:00' },
    })

    await user.click(
      screen.getByRole('button', { name: /guardar cambios/i }),
    )

    expect(
      await screen.findByText(/deben ser contiguas, sin huecos ni solapamientos/i),
    ).toBeInTheDocument()

    const puts = recordedCalls(fetchMock).filter(
      (call) => call.method === 'PUT',
    )
    expect(puts).toHaveLength(0)
  })

  it('Descartar restaura los valores guardados', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    await screen.findByText('Tarifas por tipo de vehículo')

    const dayTariff = screen.getByLabelText('Tarifa diurna carro')
    fireEvent.change(dayTariff, { target: { value: '9999' } })

    expect(screen.getByText('Cambios sin guardar')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /descartar/i }))

    expect(screen.getByText('Configuración sincronizada')).toBeInTheDocument()
    expect(dayTariff).toHaveValue(formatCop(4000))
  })
})
