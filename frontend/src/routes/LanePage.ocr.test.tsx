import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../components/feedback/ToastProvider'
import { prepareFramesForOcr } from '../lib/media-frames'
import { LanePage } from './LanePage'

// jsdom no tiene <canvas>, así que se simula la extracción de fotogramas.
vi.mock('../lib/media-frames', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/media-frames')>()
  return { ...actual, prepareFramesForOcr: vi.fn() }
})

const SEDE_CUPOS = {
  sedeId: 1,
  nombreSede: 'Sede Principal',
  umbralConfianza: 80,
  cupos: [
    { tipoVehiculo: 'CARRO', capacidadMaxima: 50, ocupados: 2, disponibles: 48 },
    { tipoVehiculo: 'MOTO', capacidadMaxima: 30, ocupados: 1, disponibles: 29 },
  ],
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function frame(): Blob {
  return new Blob(['frame'], { type: 'image/jpeg' })
}

function mockBackend(lprResponses: unknown[]) {
  const queue = [...lprResponses]
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const url = String(input)
    if (url.includes('/sedes/1/cupos')) {
      return jsonResponse(SEDE_CUPOS)
    }
    if (url.includes('/eventos')) {
      return jsonResponse([])
    }
    if (url.includes('/lpr/reconocer')) {
      return jsonResponse(queue.shift())
    }
    throw new Error(`Llamada inesperada: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function lprCalls(fetchMock: ReturnType<typeof mockBackend>) {
  return fetchMock.mock.calls.filter(([url]) => String(url).includes('/lpr/reconocer'))
}

function renderLanePage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <LanePage />
      </ToastProvider>
    </MemoryRouter>,
  )
}

describe('LanePage — HU-09 lectura de placa desde foto o video', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:vista-previa')
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.mocked(prepareFramesForOcr).mockReset()
  })

  it('lee la placa de una foto y llena placa y confianza automáticamente', async () => {
    vi.mocked(prepareFramesForOcr).mockResolvedValue([frame()])
    const fetchMock = mockBackend([
      {
        placa: 'MNP789',
        confianza: 95,
        origen: 'OCR_FASTAPI',
        requiereValidacionManual: false,
        detalle: null,
      },
    ])
    const user = userEvent.setup()
    renderLanePage()

    await user.upload(
      screen.getByLabelText(/foto o video del vehículo/i),
      new File(['foto'], 'carro.jpg', { type: 'image/jpeg' }),
    )
    expect(screen.getByAltText(/vista previa de la foto/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /leer con ocr/i }))

    expect(await screen.findByDisplayValue('MNP789')).toBeInTheDocument()
    expect(screen.getByLabelText(/nivel de confianza/i)).toHaveValue(95)
    expect(
      screen.queryByRole('region', { name: /validación manual de placa/i }),
    ).not.toBeInTheDocument()

    const [, init] = lprCalls(fetchMock)[0] ?? []
    expect(init?.method).toBe('POST')
    expect(init?.body).toBeInstanceOf(FormData)
    const sent = (init!.body as FormData).get('imagen') as File
    expect(sent).toBeInstanceOf(Blob)
    // Conserva el nombre original (el simulador Plan B lee la placa desde ahí).
    expect(sent.name).toBe('carro.jpg')
  })

  it('abre la validación manual (HU-04) si la confianza queda bajo el umbral', async () => {
    vi.mocked(prepareFramesForOcr).mockResolvedValue([frame()])
    mockBackend([
      {
        placa: 'MNP789',
        confianza: 60,
        origen: 'OCR_FASTAPI',
        requiereValidacionManual: true,
        detalle: 'Confianza OCR (60%) por debajo del umbral (80%); requiere validación manual.',
      },
    ])
    const user = userEvent.setup()
    renderLanePage()

    await user.upload(
      screen.getByLabelText(/foto o video del vehículo/i),
      new File(['foto'], 'carro.png', { type: 'image/png' }),
    )
    await user.click(screen.getByRole('button', { name: /leer con ocr/i }))

    expect(
      await screen.findByRole('region', { name: /validación manual de placa/i }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/placa a confirmar o corregir/i)).toHaveValue('MNP789')
    expect(screen.getByText('Cerrada')).toBeInTheDocument()
  })

  it('en un video prueba varios fotogramas y se queda con la mejor lectura', async () => {
    vi.mocked(prepareFramesForOcr).mockResolvedValue([frame(), frame(), frame()])
    const fetchMock = mockBackend([
      {
        placa: null,
        confianza: 0,
        origen: 'OCR_FASTAPI',
        requiereValidacionManual: true,
        detalle: 'El motor OCR no detectó una placa legible; requiere validación manual.',
      },
      {
        placa: 'XYZ12D',
        confianza: 91,
        origen: 'OCR_FASTAPI',
        requiereValidacionManual: false,
        detalle: null,
      },
      {
        placa: 'XYZ12D',
        confianza: 99,
        origen: 'OCR_FASTAPI',
        requiereValidacionManual: false,
        detalle: null,
      },
    ])
    const user = userEvent.setup()
    renderLanePage()

    await user.upload(
      screen.getByLabelText(/foto o video del vehículo/i),
      new File(['video'], 'carril.mp4', { type: 'video/mp4' }),
    )
    expect(screen.getByLabelText(/vista previa del video/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /leer con ocr/i }))

    expect(await screen.findByDisplayValue('XYZ12D')).toBeInTheDocument()
    // Al encontrar una lectura confiable (91% ≥ 80%) deja de enviar fotogramas.
    expect(lprCalls(fetchMock)).toHaveLength(2)
    expect(screen.getByText(/se analizaron 2 fotogramas/i)).toBeInTheDocument()
  })

  it('muestra el error del backend si la imagen es rechazada', async () => {
    vi.mocked(prepareFramesForOcr).mockResolvedValue([frame()])
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input)
      if (url.includes('/sedes/1/cupos')) {
        return jsonResponse(SEDE_CUPOS)
      }
      if (url.includes('/eventos')) {
        return jsonResponse([])
      }
      return jsonResponse(
        { message: 'La imagen supera el tamaño máximo permitido de 5 MB.' },
        400,
      )
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderLanePage()

    await user.upload(
      screen.getByLabelText(/foto o video del vehículo/i),
      new File(['foto'], 'carro.jpg', { type: 'image/jpeg' }),
    )
    await user.click(screen.getByRole('button', { name: /leer con ocr/i }))

    expect(await screen.findByText(/supera el tamaño máximo permitido de 5 MB/i)).toBeInTheDocument()
  })
})
