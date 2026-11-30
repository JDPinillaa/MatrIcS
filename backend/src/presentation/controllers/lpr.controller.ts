import {
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { RecognizePlateUseCase } from '../../application/use-cases/lpr/recognize-plate.use-case';
import type {
  OcrImageInput,
  OcrRecognitionResult,
} from '../../domain/ports/plate-ocr-recognizer.port';
import { Roles } from '../auth/auth.decorators';

const MAX_UPLOAD_BUFFER_BYTES = 6 * 1024 * 1024;

/**
 * Reconocimiento LPR/OCR de imágenes en carril: restringido al rol OPERADOR (HU-01 / HU-09).
 */
@Roles('OPERADOR')
@Controller('lpr')
export class LprController {
  constructor(private readonly recognizePlateUseCase: RecognizePlateUseCase) {}

  @Post('reconocer')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('imagen', {
      limits: { fileSize: MAX_UPLOAD_BUFFER_BYTES },
    }),
  )
  async reconocerPlaca(
    @UploadedFile() file: OcrImageInput | undefined,
  ): Promise<OcrRecognitionResult> {
    return this.recognizePlateUseCase.execute(file);
  }
}
