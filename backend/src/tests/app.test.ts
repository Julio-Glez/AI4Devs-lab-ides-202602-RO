import request from 'supertest';
import { app } from '../app';

jest.mock('../prisma', () => ({
  prisma: {
    candidate: {
      create: jest.fn(),
    },
  },
}));

import { prisma } from '../prisma';

describe('GET /', () => {
  it('responds with greeting', async () => {
    const response = await request(app).get('/');
    expect(response.statusCode).toBe(200);
    expect(response.text).toBe('Hola LTI!');
  });
});

describe('POST /candidates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a candidate and returns 201', async () => {
    (prisma.candidate.create as jest.Mock).mockResolvedValue({
      id: 1,
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      phone: null,
      address: null,
    } as never);

    const response = await request(app).post('/candidates').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
    });

    expect(response.statusCode).toBe(201);
    expect(response.body).toMatchObject({
      id: 1,
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
    });
  });

  it('returns 400 when email is invalid', async () => {
    const response = await request(app).post('/candidates').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'not-email',
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBeDefined();
  });
});
