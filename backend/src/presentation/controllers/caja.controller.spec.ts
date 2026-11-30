import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  ConsultarCobroPendienteUseCase,
} from '../../application/use-cases/caja/consultar-cobro-pendiente.use-case';
import {
  RegistrarPagoUseCase,
  type RegistrarPagoResult,
} from '../../application/use-cases/caja/registrar-pago.use-case';
import { configureApp } from '../../bootstrap';
import type { CobroSummary } from '../../domain/access/access.types';
import { DomainNotFoundException } from '../../domain/exceptions/domain-not-found.exception';
import { CLOCK_PORT } from '../../domain/ports/clock.port';
import {
  TOKEN_SERVICE_PORT,
  type ITokenService,
} from '../../domain/ports/token-service.port';
import { HmacJwtTokenAdapter } from '../../infrastructure/adapters/hmac-jwt-token.adapter';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { CajaController } from './caja.controller';

const IDEMPOTENCY_KEY = '550e8400-e29b-41d4-a716-446655440000';

const PENDING_CHARGE: CobroSummary = {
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
};

const PAYMENT_RESULT: RegistrarPagoResult = {
  pagoId: 12,
  cobroId: 55,
  monto: 4000,
  metodo: 'EFECTIVO',
  llaveIdempotencia: IDEMPOTENCY_KEY,
  paseVigenteHasta: '2026-11-22T10:59:59.999Z',
  pagadoEn: '2026-11-21T15:00:00.000Z',
  idempotenteReutilizado: false,
};

describe('CajaController HTTP Integration (HU-06)', () => {
  let app: INestApplication;
  let consultarUseCase: jest.Mocked<ConsultarCobroPendienteUseCase>;
  let registrarUseCase: jest.Mocked<RegistrarPagoUseCase>;
  let tokenService: ITokenService;
  let operadorToken: string;
  let adminToken: string;

  beforeAll(async () => {
    consultarUseCase = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<ConsultarCobroPendienteUseCase>;
    registrarUseCase = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<RegistrarPagoUseCase>;

    const moduleRef = await Test.createTestingModule({
      controllers: [CajaController],
      providers: [
        {
          provide: ConfigService,
          useValue: new ConfigService({
            JWT_SECRET: 'clave-de-pruebas-con-mas-de-32-caracteres-123456',
          }),
        },
        {
          provide: CLOCK_PORT,
          useValue: { now: () => new Date('2026-11-21T15:00:00.000Z') },
        },
        { provide: TOKEN_SERVICE_PORT, useClass: HmacJwtTokenAdapter },
        { provide: ConsultarCobroPendienteUseCase, useValue: consultarUseCase },
        { provide: RegistrarPagoUseCase, useValue: registrarUseCase },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    tokenService = moduleRef.get<ITokenService>(TOKEN_SERVICE_PORT);
    operadorToken = tokenService.sign({
      sub: 2,
      email: 'operador@parqueadero.local',
      rol: 'OPERADOR',
    });
    adminToken = tokenService.sign({
      sub: 1,
      email: 'admin@parqueadero.local',
      rol: 'ADMINISTRADOR',
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('Caso de Éxito: GET /cobros/pendiente devuelve el cobro PENDIENTE con su monto', async () => {
    consultarUseCase.execute.mockResolvedValue(PENDING_CHARGE);

    const response = await request(app.getHttpServer())
      .get('/cobros/pendiente')
      .query({ placa: 'abc123', sedeId: 1 })
      .set('Authorization', `Bearer ${operadorToken}`)
      .expect(200);

    expect(response.body).toEqual(PENDING_CHARGE);
    expect(consultarUseCase.execute).toHaveBeenCalledWith({
      placa: 'ABC123',
      sedeId: 1,
    });
  });

  it('Caso sin resultados: GET /cobros/pendiente responde 404 controlado', async () => {
    consultarUseCase.execute.mockRejectedValue(
      new DomainNotFoundException(
        'No se encontró un cobro PENDIENTE para la placa ZZZ999.',
        'PENDING_CHARGE_NOT_FOUND',
      ),
    );

    const response = await request(app.getHttpServer())
      .get('/cobros/pendiente')
      .query({ placa: 'ZZZ999', sedeId: 1 })
      .set('Authorization', `Bearer ${operadorToken}`)
      .expect(404);

    expect(response.body).toMatchObject({
      statusCode: 404,
      code: 'PENDING_CHARGE_NOT_FOUND',
    });
  });

  it('valida el formato de placa antes de llegar al caso de uso', async () => {
    await request(app.getHttpServer())
      .get('/cobros/pendiente')
      .query({ placa: 'AB12', sedeId: 1 })
      .set('Authorization', `Bearer ${operadorToken}`)
      .expect(400);

    expect(consultarUseCase.execute).not.toHaveBeenCalled();
  });

  it('Caso de Éxito: POST /pagos registra el pago con el operador autenticado', async () => {
    registrarUseCase.execute.mockResolvedValue(PAYMENT_RESULT);

    const response = await request(app.getHttpServer())
      .post('/pagos')
      .set('Authorization', `Bearer ${operadorToken}`)
      .send({
        cobroId: 55,
        llaveIdempotencia: IDEMPOTENCY_KEY,
        metodo: 'EFECTIVO',
      })
      .expect(201);

    expect(response.body).toEqual(PAYMENT_RESULT);
    expect(registrarUseCase.execute).toHaveBeenCalledWith({
      cobroId: 55,
      llaveIdempotencia: IDEMPOTENCY_KEY,
      metodo: 'EFECTIVO',
      usuarioId: 2,
    });
  });

  it.each(['DATAFONO', 'QR_BRE_B'] as const)(
    'acepta el método %s y lo registra igual que el efectivo',
    async (metodo) => {
      registrarUseCase.execute.mockResolvedValue({
        ...PAYMENT_RESULT,
        metodo,
      });

      const response = await request(app.getHttpServer())
        .post('/pagos')
        .set('Authorization', `Bearer ${operadorToken}`)
        .send({
          cobroId: 55,
          llaveIdempotencia: IDEMPOTENCY_KEY,
          metodo,
        })
        .expect(201);

      expect(response.body.metodo).toBe(metodo);
      expect(registrarUseCase.execute).toHaveBeenCalledWith({
        cobroId: 55,
        llaveIdempotencia: IDEMPOTENCY_KEY,
        metodo,
        usuarioId: 2,
      });
    },
  );

  it('Caso de Idempotencia: un segundo POST del mismo cobro responde 201 con el estado pagado, sin fallar', async () => {
    registrarUseCase.execute
      .mockResolvedValueOnce(PAYMENT_RESULT)
      .mockResolvedValueOnce({
        ...PAYMENT_RESULT,
        idempotenteReutilizado: true,
      });

    const payload = {
      cobroId: 55,
      llaveIdempotencia: IDEMPOTENCY_KEY,
      metodo: 'EFECTIVO',
    };

    const first = await request(app.getHttpServer())
      .post('/pagos')
      .set('Authorization', `Bearer ${operadorToken}`)
      .send(payload)
      .expect(201);

    const second = await request(app.getHttpServer())
      .post('/pagos')
      .set('Authorization', `Bearer ${operadorToken}`)
      .send(payload)
      .expect(201);

    expect(first.body.idempotenteReutilizado).toBe(false);
    expect(second.body).toMatchObject({
      pagoId: PAYMENT_RESULT.pagoId,
      cobroId: 55,
      idempotenteReutilizado: true,
    });
    expect(registrarUseCase.execute).toHaveBeenCalledTimes(2);
  });

  it('rechaza un cuerpo inválido (llave que no es UUID o método no soportado)', async () => {
    await request(app.getHttpServer())
      .post('/pagos')
      .set('Authorization', `Bearer ${operadorToken}`)
      .send({ cobroId: 55, llaveIdempotencia: 'no-es-uuid', metodo: 'TARJETA' })
      .expect(400);

    expect(registrarUseCase.execute).not.toHaveBeenCalled();
  });

  it('rechaza sin token (401) y a un rol distinto de OPERADOR (403)', async () => {
    await request(app.getHttpServer())
      .get('/cobros/pendiente')
      .query({ placa: 'ABC123', sedeId: 1 })
      .expect(401);

    await request(app.getHttpServer())
      .post('/pagos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        cobroId: 55,
        llaveIdempotencia: IDEMPOTENCY_KEY,
        metodo: 'EFECTIVO',
      })
      .expect(403);
  });
});
