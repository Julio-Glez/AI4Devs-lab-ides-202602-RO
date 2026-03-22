import path from 'path';
import { isSafeUploadsRelativePath } from '../infrastructure/cvPathValidation';

describe('isSafeUploadsRelativePath', () => {
  const cwd = path.resolve(__dirname, '..', '..');

  it('allows uploads/ file under cwd', () => {
    expect(isSafeUploadsRelativePath('uploads/abc.pdf', cwd)).toBe(true);
  });

  it('rejects path outside uploads', () => {
    expect(isSafeUploadsRelativePath('other/abc.pdf', cwd)).toBe(false);
  });

  it('rejects traversal', () => {
    expect(isSafeUploadsRelativePath('uploads/..\\x.pdf', cwd)).toBe(false);
  });

  it('rejects empty', () => {
    expect(isSafeUploadsRelativePath('', cwd)).toBe(false);
  });

  it('treats uploads/ as the uploads root when normalized', () => {
    expect(isSafeUploadsRelativePath('uploads/', cwd)).toBe(true);
  });
});
