/**
 * Isolated module load so RATE_LIMIT_MAX applies before app wiring.
 */
describe('POST /candidates rate limit', () => {
  it('returns 429 after exceeding max requests in window', async () => {
    jest.resetModules();
    process.env.RATE_LIMIT_MAX = '1';
    process.env.RATE_LIMIT_WINDOW_MS = '600000';
    process.env.DATABASE_URL =
      process.env.DATABASE_URL ||
      'postgresql://jest:jest@127.0.0.1:5432/jest';
    process.env.FRONTEND_URL = 'http://localhost:3000';

    jest.doMock('../prisma', () => ({
      prisma: {
        candidate: {
          create: jest.fn().mockResolvedValue({
            id: 1,
            firstName: 'J',
            lastName: 'D',
            email: 'j@e.com',
            phone: null,
            address: null,
          }),
        },
      },
    }));

    const request = require('supertest');
    const { app } = require('../app');

    const r1 = await request(app).post('/candidates').send({
      firstName: 'J',
      lastName: 'D',
      email: 'first@example.com',
    });
    expect(r1.status).toBe(201);

    const r2 = await request(app).post('/candidates').send({
      firstName: 'K',
      lastName: 'L',
      email: 'second@example.com',
    });
    expect(r2.status).toBe(429);
    expect(r2.body.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
