import { ALLOWED_UPLOAD_MIMES } from '../constants/upload';

const PDF_PREFIX = Buffer.from('%PDF');

/** OLE compound document (legacy .doc) */
const DOC_MAGIC = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

/** ZIP local file header (DOCX is OOXML inside a ZIP) */
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

function startsWith(buf: Buffer, prefix: Buffer): boolean {
  if (buf.length < prefix.length) {
    return false;
  }
  return prefix.compare(buf, 0, prefix.length) === 0;
}

/**
 * Verifies that the first bytes of a file match the claimed MIME type (defense against spoofed types).
 */
export function bufferMatchesUploadMime(
  buffer: Buffer,
  mime: string
): boolean {
  if (!ALLOWED_UPLOAD_MIMES.has(mime)) {
    return false;
  }
  if (mime === 'application/pdf') {
    return startsWith(buffer, PDF_PREFIX);
  }
  if (
    mime ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return startsWith(buffer, ZIP_MAGIC);
  }
  if (mime === 'application/msword') {
    return startsWith(buffer, DOC_MAGIC);
  }
  return false;
}
