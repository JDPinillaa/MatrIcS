import { describe, expect, it } from 'vitest'
import { frameFileName, getMediaKind } from './media-frames'

describe('getMediaKind', () => {
  it('reconoce fotos por su tipo', () => {
    expect(getMediaKind(new File(['x'], 'carro.jpg', { type: 'image/jpeg' }))).toBe('image')
    expect(getMediaKind(new File(['x'], 'carro.png', { type: 'image/png' }))).toBe('image')
  })

  it('reconoce videos por su tipo o por la extensión', () => {
    expect(getMediaKind(new File(['x'], 'carril.mp4', { type: 'video/mp4' }))).toBe('video')
    expect(getMediaKind(new File(['x'], 'carril.mov', { type: '' }))).toBe('video')
  })

  it('rechaza archivos que no son foto ni video', () => {
    expect(getMediaKind(new File(['x'], 'notas.pdf', { type: 'application/pdf' }))).toBeNull()
  })
})

describe('frameFileName', () => {
  it('conserva el nombre original para que el simulador lea la placa', () => {
    const foto = new File(['x'], 'ABC123.png', { type: 'image/png' })
    expect(frameFileName(foto, 0, 1)).toBe('ABC123.jpg')

    const video = new File(['x'], 'XYZ12D.mp4', { type: 'video/mp4' })
    expect(frameFileName(video, 2, 5)).toBe('XYZ12D-3.jpg')
  })
})
