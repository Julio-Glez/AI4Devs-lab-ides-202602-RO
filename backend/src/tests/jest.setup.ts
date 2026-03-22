process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://jest:jest@127.0.0.1:5432/jest';
process.env.FRONTEND_URL =
  process.env.FRONTEND_URL || 'http://localhost:3000';
process.env.RATE_LIMIT_MAX = process.env.RATE_LIMIT_MAX || '10000';
