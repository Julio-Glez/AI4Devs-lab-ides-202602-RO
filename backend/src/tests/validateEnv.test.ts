import { validateEnv } from '../config/validateEnv';

describe('validateEnv', () => {
  const original = process.env.DATABASE_URL;

  afterEach(() => {
    process.env.DATABASE_URL = original;
  });

  it('throws when DATABASE_URL is missing', () => {
    delete process.env.DATABASE_URL;
    expect(() => validateEnv()).toThrow(/DATABASE_URL/);
  });

  it('throws when DATABASE_URL is only whitespace', () => {
    process.env.DATABASE_URL = '   ';
    expect(() => validateEnv()).toThrow(/DATABASE_URL/);
  });

  it('does not throw when DATABASE_URL is set', () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
    expect(() => validateEnv()).not.toThrow();
  });
});
