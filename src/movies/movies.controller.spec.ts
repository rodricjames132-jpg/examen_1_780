import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { MoviesController } from './movies.controller';
import { MoviesService } from './movies.service';

describe('MoviesController', () => {
  let app: INestApplication;

  const mockService = {
    search: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MoviesController],
      providers: [
        {
          provide: MoviesService,
          useValue: mockService,
        },
      ],
    }).compile();

    app = module.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        errorHttpStatusCode: 422,
      }),
    );

    await app.init();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('GET /movies/search retorna 200', async () => {
    mockService.search.mockResolvedValue([]);

    const res = await request(app.getHttpServer())
      .get('/movies/search')
      .expect(200);

    expect(res.body).toEqual([]);
  });

  it('GET /movies/search con genre válido', async () => {
    mockService.search.mockResolvedValue([]);

    await request(app.getHttpServer())
      .get('/movies/search?genre=drama')
      .expect(200);
  });

  it('GET /movies/search con genre inválido retorna 422', async () => {
    await request(app.getHttpServer())
      .get('/movies/search?genre=invalid')
      .expect(422);
  });
});