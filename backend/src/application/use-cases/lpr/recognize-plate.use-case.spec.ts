import { BusinessValidationException } from '../../../domain/exceptions/business-validation.exception';
import type {
  IPlateOcrRecognizer,
  OcrImageInput,
  OcrRecognitionResult,
} from '../../../domain/ports/plate-ocr-recognizer.port';
import { RecognizePlateUseCase } from './recognize-plate.use-case';

describe('RecognizePlateUseCase (HU-09)', () => {
  const validJpg: OcrImageInput = {
    originalname: 'placa_ABC123.jpg',
    mimetype: 'image/jpeg',
    size: 2048,
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  };

  function buildUseCase() {
    const recognizer: jest.Mocked<IPlateOcrRecognizer> = {
      recognize: jest.fn(),
    };
    return { useCase: new RecognizePlateUseCase(recognizer), recognizer };
  }

  it('delega imágenes .jpg/.png válidas al adaptador OCR configurado', async () => {
    const { useCase, recognizer } = buildUseCase();
    const expected: OcrRecognitionResult = {
      placa: 'ABC123',
      confianza: 94.2,
      origen: 'OCR_FASTAPI',
      requiereValidacionManual: false,
      detalle: null,
    };
    recognizer.recognize.mockResolvedValue(expected);

    const result = await useCase.execute(validJpg);

    expect(result).toEqual(expected);
    expect(recognizer.recognize).toHaveBeenCalledWith(validJpg);
  });

  it('acepta imágenes .webp válidas', async () => {
    const { useCase, recognizer } = buildUseCase();
    const webp: OcrImageInput = {
      originalname: 'carro_ABC123.webp',
      mimetype: 'image/webp',
      size: 2048,
      buffer: Buffer.from('RIFF0000WEBP'),
    };
    recognizer.recognize.mockResolvedValue({
      placa: 'ABC123',
      confianza: 90,
      origen: 'OCR_FASTAPI',
      requiereValidacionManual: false,
      detalle: null,
    });

    await useCase.execute(webp);

    expect(recognizer.recognize).toHaveBeenCalledWith(webp);
  });

  it('acepta imágenes .jfif válidas (JPEG descargado en Windows)', async () => {
    const { useCase, recognizer } = buildUseCase();
    const jfif: OcrImageInput = {
      originalname: 'images.jfif',
      mimetype: 'image/jpeg',
      size: 2048,
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
    };
    recognizer.recognize.mockResolvedValue({
      placa: 'JNU540',
      confianza: 99.8,
      origen: 'OCR_FASTAPI',
      requiereValidacionManual: false,
      detalle: null,
    });

    await useCase.execute(jfif);

    expect(recognizer.recognize).toHaveBeenCalledWith(jfif);
  });

  it('rechaza archivos de texto (.txt) con INVALID_IMAGE_FORMAT', async () => {
    const { useCase, recognizer } = buildUseCase();

    await expect(
      useCase.execute({
        originalname: 'notas.txt',
        mimetype: 'text/plain',
        size: 12,
        buffer: Buffer.from('no es imagen'),
      }),
    ).rejects.toThrow(BusinessValidationException);
    expect(recognizer.recognize).not.toHaveBeenCalled();
  });

  it('rechaza peticiones sin archivo adjunto (IMAGE_REQUIRED)', async () => {
    const { useCase, recognizer } = buildUseCase();

    await expect(useCase.execute(undefined)).rejects.toThrow(
      BusinessValidationException,
    );
    expect(recognizer.recognize).not.toHaveBeenCalled();
  });

  it('rechaza formatos distintos a .jpg/.png/.webp (INVALID_IMAGE_FORMAT)', async () => {
    const { useCase, recognizer } = buildUseCase();

    await expect(
      useCase.execute({
        originalname: 'documento.pdf',
        mimetype: 'application/pdf',
        size: 1000,
        buffer: Buffer.from('%PDF-1.4'),
      }),
    ).rejects.toThrow(BusinessValidationException);
    expect(recognizer.recognize).not.toHaveBeenCalled();
  });

  it('rechaza imágenes que superan 5 MB (IMAGE_TOO_LARGE)', async () => {
    const { useCase, recognizer } = buildUseCase();

    await expect(
      useCase.execute({
        ...validJpg,
        size: 6 * 1024 * 1024,
      }),
    ).rejects.toThrow(BusinessValidationException);
    expect(recognizer.recognize).not.toHaveBeenCalled();
  });
});
