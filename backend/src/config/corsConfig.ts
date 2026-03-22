/**
 * Origins allowed for browser CORS (comma-separated ALLOWED_ORIGINS, else FRONTEND_URL, else CRA default).
 */
export function getAllowedCorsOrigins(): string[] {
  const fromList = process.env.ALLOWED_ORIGINS?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (fromList && fromList.length > 0) {
    return fromList;
  }
  const single = process.env.FRONTEND_URL?.trim();
  if (single) {
    return [single];
  }
  return ['http://localhost:3000'];
}
