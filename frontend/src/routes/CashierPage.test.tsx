import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CobroSummaryDto, PagoResponseDto } from '../api/types'
import { ToastProvider } from '../components/feedback/ToastProvider'
import { CashierPage } from './CashierPage'

const PENDING_CHARGE: CobroSummaryDto = {
  id: 55,
  sedeId: 1,
  placa: 'ABC123',
  tipoVehiculo: 'CARRO',
  fechaDiaOperativo: '2026-11-21',
  franjaAplicada: 'DIURNA',
  valorAplicado: 4000,
  estado: 'PENDIENTE',
  generadoEn: '2026-11-21T13:10:00.000Z',
  pagadoEn: null,
}

const PAID_CHARGE: CobroSummaryDto = {
  ...PENDING_CHARGE,
  estado: 'PAGADO',
  pagadoEn: '2026-11-21T15:00:00.000Z',
  metodoPago: 'EFECTIVO',
}

const PAYMENT: PagoResponseDto = {
  pagoId: 12,
  cobroId: 55,
  monto: 4000,
  metodo: 'EFECTIVO',
  llaveIdempotencia: '550e8400-e29b-41d4-a716-446655440000',
  paseVigenteHasta: '2026-11-22T10:59:59.999Z',
  pagadoEn: '2026-11-21T15:00:00.000Z',
  idempotenteReutilizado: false,
}

const NOT_FOUND_PAYLOAD = {
  statusCode: 404,
  error: 'Not Found',
  code: 'PENDING_CHARGE_NOT_FOUND',
  message:
    'No se encontró un cobro PENDIENTE para la placa ZZZ999 en el día operativo 2026-11-21.',
  timestamp: '2026-11-21T15:00:00.000Z',
  path: '/cobros/pendiente',
}

type FetchHandler = () => Response | Promise<Response>

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function buildFetchMock(handlers: {
  pending: FetchHandler
  payment: FetchHandler
  charges: FetchHandler
}) {
  return vi.fn<typeof fetch>(async (input) => {
    const url = String(input)

    if (url.includes('/cobros/pendiente')) {
      return handlers.pending()
    }
    if (url.includes('/pagos')) {
      return handlers.payment()
    }
    if (url.includes('/cobros')) {
      return handlers.charges()
    }

    throw new Error(`URL inesperada en la prueba: ${url}`)
  })
}

function renderCashierPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <CashierPage />
      </ToastProvider>
    </MemoryRouter>,
  )
}

async function searchPlate(plate: string): Promise<void> {
  const user = userEvent.setup()
  const plateInput = screen.getByLabelText(/placa del vehículo/i)
  await user.clear(plateInput)
  await user.type(plateInput, plate)
  await user.click(screen.getByRole('button', { name: /buscar cobro/i }))
}

async function enterCashReceived(
  user: ReturnType<typeof userEvent.setup>,
  amount: string,
): Promise<void> {
  const input = screen.getByLabelText(/efectivo recibido/i)
  await user.clear(input)
  await user.type(input, amount)
}

function callsTo(fetchMock: ReturnType<typeof buildFetchMock>, fragment: string) {
  return fetchMock.mock.calls.filter(([input]) =>
    String(input).includes(fragment),
  )
}

describe('CashierPage — HU-06 pago en efectivo idempotente y pase diario', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('Caso de Éxito: busca la placa, muestra el cobro, registra el pago y actualiza los cobros del turno', async () => {
    let shiftCharges: CobroSummaryDto[] = []
    const fetchMock = buildFetchMock({
      pending: () => jsonResponse(PENDING_CHARGE),
      payment: () => {
        shiftCharges = [PAID_CHARGE]
        return jsonResponse(PAYMENT, 201)
      },
      charges: () => jsonResponse(shiftCharges),
    })

    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderCashierPage()

    await searchPlate('abc123')

    expect(
      await screen.findByRole('region', { name: /cobro pendiente/i }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/4\.000/).length).toBeGreaterThan(0)

    const pendingCalls = callsTo(fetchMock, '/cobros/pendiente')
    expect(String(pendingCalls[0][0])).toContain(
      '/cobros/pendiente?placa=ABC123&sedeId=1',
    )

    await enterCashReceived(user, '5000')
    expect(screen.getByText('Cambio')).toBeInTheDocument()
    expect(screen.getByText(/\$ 1\.000/)).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: /registrar pago/i }),
    )

    expect(
      await screen.findByRole('region', { name: /comprobante de pago/i }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Pago registrado').length).toBeGreaterThan(0)
    expect(
      screen.getAllByText(/pase vigente hasta/i).length,
    ).toBeGreaterThan(0)

    const table = await screen.findByRole('region', {
      name: /cobros del turno/i,
    })
    expect(within(table).getByText('ABC123')).toBeInTheDocument()
    expect(within(table).getByText('Efectivo')).toBeInTheDocument()
    expect(within(table).getByText('Pagado')).toBeInTheDocument()
    expect(within(table).getByText(/total cobrado/i)).toBeInTheDocument()

    const paymentCall = callsTo(fetchMock, '/pagos')[0]
    const paymentBody = JSON.parse(String(paymentCall[1]?.body)) as {
      cobroId: number
      llaveIdempotencia: string
      metodo: string
    }
    expect(paymentBody).toMatchObject({
      cobroId: 55,
      metodo: 'EFECTIVO',
    })
    expect(paymentBody.llaveIdempotencia).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    )
  })

  it.each([
    ['DATAFONO', 'Datáfono'],
    ['QR_BRE_B', 'QR Bre-B'],
  ] as const)(
    'registra el pago con el método %s igual que con efectivo',
    async (metodo, label) => {
      let shiftCharges: CobroSummaryDto[] = []
      const paidCharge: CobroSummaryDto = {
        ...PENDING_CHARGE,
        estado: 'PAGADO',
        pagadoEn: PAYMENT.pagadoEn,
        metodoPago: metodo,
      }
      const fetchMock = buildFetchMock({
        pending: () => jsonResponse(PENDING_CHARGE),
        payment: () => {
          shiftCharges = [paidCharge]
          return jsonResponse({ ...PAYMENT, metodo }, 201)
        },
        charges: () => jsonResponse(shiftCharges),
      })

      vi.stubGlobal('fetch', fetchMock)
      const user = userEvent.setup()
      renderCashierPage()

      await searchPlate('ABC123')

      const methodButton = screen.getByRole('button', {
        name: new RegExp(label, 'i'),
      })
      await user.click(methodButton)
      expect(methodButton).toHaveAttribute('aria-pressed', 'true')
      expect(
        screen.getByText(
          metodo === 'DATAFONO'
            ? /Cobra \$ 4\.000 en el datáfono/i
            : /Solicita \$ 4\.000 por QR Bre-B/i,
        ),
      ).toBeInTheDocument()
      expect(
        screen.queryByText(/Cobra en el datáfono y luego registra el pago/i),
      ).not.toBeInTheDocument()

      await user.click(
        screen.getByRole('button', { name: /registrar pago/i }),
      )

      const receipt = await screen.findByRole('region', {
        name: /comprobante de pago/i,
      })
      expect(within(receipt).getByText(label)).toBeInTheDocument()

      const paymentCall = callsTo(fetchMock, '/pagos')[0]
      const paymentBody = JSON.parse(String(paymentCall[1]?.body)) as {
        metodo: string
      }
      expect(paymentBody.metodo).toBe(metodo)

      const table = await screen.findByRole('region', {
        name: /cobros del turno/i,
      })
      expect(within(table).getByText(label)).toBeInTheDocument()
    },
  )

  it('calcula la devuelta y bloquea el pago cuando el efectivo no cubre el cobro', async () => {
    const fetchMock = buildFetchMock({
      pending: () => jsonResponse(PENDING_CHARGE),
      payment: () => jsonResponse({}, 500),
      charges: () => jsonResponse([]),
    })

    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderCashierPage()

    await searchPlate('ABC123')
    const payButton = screen.getByRole('button', {
      name: /registrar pago/i,
    })
    expect(payButton).toBeDisabled()

    await enterCashReceived(user, '3000')
    expect(
      await screen.findByText(/Faltan \$ 1\.000 para cubrir el cobro/i),
    ).toBeInTheDocument()
    expect(payButton).toBeDisabled()

    await enterCashReceived(user, '5000')
    expect(await screen.findByText('Cambio')).toBeInTheDocument()
    expect(screen.getByText(/\$ 1\.000/)).toBeInTheDocument()
    expect(payButton).toBeEnabled()
  })

  it('Caso de Idempotencia: si el backend devuelve un pago ya registrado, no muestra un fallo y explica que no se duplicó', async () => {
    const fetchMock = buildFetchMock({
      pending: () => jsonResponse(PENDING_CHARGE),
      payment: () =>
        jsonResponse({ ...PAYMENT, idempotenteReutilizado: true }, 201),
      charges: () => jsonResponse([PAID_CHARGE]),
    })

    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderCashierPage()

    await searchPlate('ABC123')
    await enterCashReceived(user, '4000')
    await user.click(
      await screen.findByRole('button', { name: /registrar pago/i }),
    )

    expect(
      (await screen.findAllByText('Pago ya registrado')).length,
    ).toBeGreaterThan(0)
    expect(
      (
        await screen.findAllByText(
          /se devolvió el pago existente sin duplicar dinero/i,
        )
      ).length,
    ).toBeGreaterThan(0)
  })

  it('Caso de Error: sin cobro pendiente muestra el mensaje del backend y no habilita el pago', async () => {
    const fetchMock = buildFetchMock({
      pending: () => jsonResponse(NOT_FOUND_PAYLOAD, 404),
      payment: () => jsonResponse({}, 500),
      charges: () => jsonResponse([]),
    })

    vi.stubGlobal('fetch', fetchMock)
    renderCashierPage()

    await searchPlate('ZZZ999')

    expect(
      (await screen.findAllByText(/no se encontró un cobro PENDIENTE/i)).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getByRole('button', { name: /registrar pago/i }),
    ).toBeDisabled()
  })

  it('valida el formato de la placa antes de consultar el cobro', async () => {
    const fetchMock = buildFetchMock({
      pending: () => jsonResponse({}, 500),
      payment: () => jsonResponse({}, 500),
      charges: () => jsonResponse([]),
    })

    vi.stubGlobal('fetch', fetchMock)
    renderCashierPage()

    await searchPlate('AB12')

    expect(
      (await screen.findAllByText(/formato de placa inválido/i)).length,
    ).toBeGreaterThan(0)
    expect(callsTo(fetchMock, '/cobros/pendiente')).toHaveLength(0)
    expect(callsTo(fetchMock, '/pagos')).toHaveLength(0)
  })

  it('reutiliza la misma llave de idempotencia al reintentar un pago fallido', async () => {
    let paymentAttempts = 0
    const fetchMock = buildFetchMock({
      pending: () => jsonResponse(PENDING_CHARGE),
      payment: async () => {
        paymentAttempts += 1
        if (paymentAttempts === 1) {
          throw new TypeError('Failed to fetch')
        }
        return jsonResponse(PAYMENT, 201)
      },
      charges: () => jsonResponse([PAID_CHARGE]),
    })

    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderCashierPage()

    await searchPlate('ABC123')
    await enterCashReceived(user, '5000')
    const payButton = await screen.findByRole('button', {
      name: /registrar pago/i,
    })

    await user.click(payButton)
    expect(
      (await screen.findAllByText(/no se pudo contactar al servidor/i)).length,
    ).toBeGreaterThan(0)

    await user.click(
      screen.getByRole('button', { name: /registrar pago/i }),
    )
    expect(
      await screen.findByRole('region', { name: /comprobante de pago/i }),
    ).toBeInTheDocument()

    const paymentCalls = callsTo(fetchMock, '/pagos')
    const firstPayment = JSON.parse(String(paymentCalls[0][1]?.body)) as {
      llaveIdempotencia: string
    }
    const retriedPayment = JSON.parse(String(paymentCalls[1][1]?.body)) as {
      llaveIdempotencia: string
    }

    expect(retriedPayment.llaveIdempotencia).toBe(
      firstPayment.llaveIdempotencia,
    )
  })
})
