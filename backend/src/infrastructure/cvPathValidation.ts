import path from 'path';

/**
 * Ensures client-supplied paths stay under the project uploads directory (no traversal).
 */
export function isSafeUploadsRelativePath(filePath: string, cwd: string): boolean {
  const normalized = filePath.replace(/\\/g, '/').trim();
  if (!normalized || normalized.includes('..')) {
    return false;
  }
  if (!normalized.startsWith('uploads/')) {
    return false;
  }
  const segments = normalized.split('/').filter(Boolean);
  const resolved = path.resolve(cwd, ...segments);
  const uploadsRoot = path.resolve(cwd, 'uploads');
  return resolved.startsWith(uploadsRoot + path.sep) || resolved === uploadsRoot;
}
