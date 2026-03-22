import { bufferMatchesUploadMime } from '../infrastructure/fileSignature';

describe('bufferMatchesUploadMime', () => {
  it('accepts PDF when buffer starts with %PDF', () => {
    const buf = Buffer.from('%PDF-1.4\n');
    expect(
      bufferMatchesUploadMime(buf, 'application/pdf')
    ).toBe(true);
  });

  it('rejects PDF mime when buffer is not PDF', () => {
    const buf = Buffer.from('not a pdf');
    expect(
      bufferMatchesUploadMime(buf, 'application/pdf')
    ).toBe(false);
  });

  it('accepts DOCX mime when buffer starts with ZIP magic', () => {
    const buf = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      Buffer.alloc(8),
    ]);
    expect(
      bufferMatchesUploadMime(
        buf,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      )
    ).toBe(true);
  });

  it('accepts legacy DOC mime when buffer has OLE magic', () => {
    const buf = Buffer.concat([
      Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
      Buffer.alloc(8),
    ]);
    expect(bufferMatchesUploadMime(buf, 'application/msword')).toBe(true);
  });

  it('returns false for unknown mime', () => {
    expect(bufferMatchesUploadMime(Buffer.from('x'), 'text/plain')).toBe(
      false
    );
  });

  it('returns false when buffer is shorter than signature prefix', () => {
    expect(bufferMatchesUploadMime(Buffer.alloc(0), 'application/pdf')).toBe(
      false
    );
  });
});
