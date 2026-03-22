import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { AppHttpError } from '../application/errors';

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppHttpError) {
    const payload: { message: string; code?: string } = {
      message: err.message,
    };
    if (err.code) {
      payload.code = err.code;
    }
    res.status(err.statusCode).json(payload);
    return;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        message: 'File is too large. Maximum size is 10 MB.',
        code: 'FILE_TOO_LARGE',
      });
      return;
    }
    res.status(400).json({
      message: err.message,
      code: 'UPLOAD_ERROR',
    });
    return;
  }

  if (err instanceof Error && err.message === 'INVALID_FILE_TYPE') {
    res.status(400).json({
      message: 'Invalid file type. Only PDF and DOCX are allowed.',
      code: 'INVALID_FILE_TYPE',
    });
    return;
  }

  const status =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;
  if (status === 413) {
    res.status(413).json({
      message: 'Request body is too large.',
      code: 'PAYLOAD_TOO_LARGE',
    });
    return;
  }

  if (process.env.NODE_ENV === 'production') {
    console.error('Internal server error');
  } else {
    const stack = err instanceof Error ? err.stack : String(err);
    console.error(stack);
  }
  res.status(500).json({ message: 'Internal server error.' });
}
