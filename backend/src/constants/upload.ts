/** MIME types allowed for resume uploads (Multer and POST /candidates cv.fileType). */
export const ALLOWED_UPLOAD_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
