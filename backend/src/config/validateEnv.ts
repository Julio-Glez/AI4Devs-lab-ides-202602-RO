/**
 * Validates required environment variables at process startup.
 */
export function validateEnv(): void {
  const db = process.env.DATABASE_URL?.trim();
  if (!db) {
    throw new Error(
      'Missing required environment variable: DATABASE_URL. Set it in backend/.env (see development guide).'
    );
  }
}
