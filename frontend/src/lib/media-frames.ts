/**
 * Utilidades para preparar fotos y videos antes de enviarlos al motor LPR.
 * El backend solo acepta .jpg/.png de máximo 5 MB, así que todo se convierte
 * aquí a JPEG redimensionado. Los videos se procesan sacando fotogramas en el
 * navegador (con <video> + <canvas>), sin cambiar el backend.
 */

export const MAX_FRAME_WIDTH = 1280
export const JPEG_QUALITY = 0.85
export const DEFAULT_VIDEO_FRAMES = 5

export const ACCEPTED_MEDIA_TYPES =
  'image/jpeg,image/png,image/webp,.jfif,video/mp4,video/webm,video/quicktime'

export type MediaKind = 'image' | 'video'

export function getMediaKind(file: File): MediaKind | null {
  if (file.type.startsWith('image/')) {
    return 'image'
  }
  if (file.type.startsWith('video/')) {
    return 'video'
  }
  if (/\.(mp4|webm|mov)$/i.test(file.name)) {
    return 'video'
  }
  if (/\.(jpe?g|jfif|png|webp)$/i.test(file.name)) {
    return 'image'
  }
  return null
}

function scaledSize(width: number, height: number, maxWidth: number) {
  if (width <= maxWidth) {
    return { width, height }
  }
  const ratio = maxWidth / width
  return { width: maxWidth, height: Math.round(height * ratio) }
}

function drawToJpeg(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  maxWidth: number,
): Promise<Blob> {
  const { width, height } = scaledSize(sourceWidth, sourceHeight, maxWidth)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return Promise.reject(new Error('El navegador no permite procesar la imagen.'))
  }
  ctx.drawImage(source, 0, 0, width, height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error('No se pudo convertir la imagen a JPG.')),
      'image/jpeg',
      JPEG_QUALITY,
    )
  })
}

/** Convierte cualquier foto a JPEG de máximo 1280 px de ancho. */
export function imageFileToJpeg(
  file: File,
  maxWidth = MAX_FRAME_WIDTH,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      drawToJpeg(img, img.naturalWidth, img.naturalHeight, maxWidth)
        .then(resolve, reject)
        .finally(() => URL.revokeObjectURL(url))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se pudo abrir la imagen. Usa una foto .jpg o .png.'))
    }
    img.src = url
  })
}

function waitForEvent(target: HTMLVideoElement, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const onOk = () => {
      cleanup()
      resolve()
    }
    const onError = () => {
      cleanup()
      reject(new Error('No se pudo leer el video. Prueba con un .mp4 o .webm.'))
    }
    const cleanup = () => {
      target.removeEventListener(event, onOk)
      target.removeEventListener('error', onError)
    }
    target.addEventListener(event, onOk, { once: true })
    target.addEventListener('error', onError, { once: true })
  })
}

/**
 * Saca `count` fotogramas repartidos a lo largo del video y los devuelve
 * como JPEG, listos para enviarlos uno por uno a POST /lpr/reconocer.
 */
export async function extractVideoFrames(
  file: File,
  count = DEFAULT_VIDEO_FRAMES,
  maxWidth = MAX_FRAME_WIDTH,
): Promise<Blob[]> {
  const url = URL.createObjectURL(file)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'

  try {
    const loaded = waitForEvent(video, 'loadeddata')
    video.src = url
    await loaded

    const duration = Number.isFinite(video.duration) ? video.duration : 0
    if (duration <= 0) {
      // Video sin duración conocida: se usa solo el fotograma actual.
      return [
        await drawToJpeg(video, video.videoWidth, video.videoHeight, maxWidth),
      ]
    }

    const frames: Blob[] = []

    for (let i = 1; i <= count; i += 1) {
      const time = (duration * i) / (count + 1)
      const seeked = waitForEvent(video, 'seeked')
      video.currentTime = time
      await seeked
      frames.push(
        await drawToJpeg(video, video.videoWidth, video.videoHeight, maxWidth),
      )
    }

    return frames
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}

/**
 * Nombre con el que se envía cada imagen. Conserva el nombre original porque el
 * simulador (LPR_MODE=simulator, Plan B) lee la placa desde el nombre del archivo,
 * p. ej. `ABC123.mp4` → `ABC123-1.jpg`.
 */
export function frameFileName(file: File, index: number, total: number): string {
  const base = file.name.replace(/\.[^.]+$/, '').trim() || 'captura'
  return total > 1 ? `${base}-${index + 1}.jpg` : `${base}.jpg`
}

/** Devuelve las imágenes JPEG a enviar al OCR según sea foto o video. */
export async function prepareFramesForOcr(file: File): Promise<Blob[]> {
  const kind = getMediaKind(file)
  if (kind === 'image') {
    return [await imageFileToJpeg(file)]
  }
  if (kind === 'video') {
    return extractVideoFrames(file)
  }
  throw new Error('Formato no soportado. Sube una foto (.jpg, .png) o un video (.mp4, .webm, .mov).')
}
