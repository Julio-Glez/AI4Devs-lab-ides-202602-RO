import { getAllowedCorsOrigins } from '../config/corsConfig';

describe('getAllowedCorsOrigins', () => {
  const save = {
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS,
    FRONTEND_URL: process.env.FRONTEND_URL,
  };

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = save.ALLOWED_ORIGINS;
    process.env.FRONTEND_URL = save.FRONTEND_URL;
  });

  it('uses ALLOWED_ORIGINS when set', () => {
    process.env.ALLOWED_ORIGINS = 'http://a.com, http://b.com';
    delete process.env.FRONTEND_URL;
    expect(getAllowedCorsOrigins()).toEqual(['http://a.com', 'http://b.com']);
  });

  it('uses FRONTEND_URL when ALLOWED_ORIGINS is empty', () => {
    delete process.env.ALLOWED_ORIGINS;
    process.env.FRONTEND_URL = 'http://app.example';
    expect(getAllowedCorsOrigins()).toEqual(['http://app.example']);
  });

  it('defaults to localhost:3000 when no env is set', () => {
    delete process.env.ALLOWED_ORIGINS;
    delete process.env.FRONTEND_URL;
    expect(getAllowedCorsOrigins()).toEqual(['http://localhost:3000']);
  });
});
