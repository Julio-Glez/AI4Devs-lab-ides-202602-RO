import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { AppHttpError } from '../application/errors';
import { errorMiddleware } from '../middleware/errorMiddleware';

function mockRes(): Response {
  const res = {} as Response;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('errorMiddleware', () => {
  it('handles AppHttpError with code', () => {
    const res = mockRes();
    const err = new AppHttpError(400, 'Bad', 'VALIDATION_ERROR');
    errorMiddleware(err, {} as Request, res, jest.fn() as NextFunction);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Bad',
      code: 'VALIDATION_ERROR',
    });
  });

  it('handles AppHttpError without code', () => {
    const res = mockRes();
    const err = new AppHttpError(400, 'Bad only');
    errorMiddleware(err, {} as Request, res, jest.fn() as NextFunction);
    expect(res.json).toHaveBeenCalledWith({ message: 'Bad only' });
  });

  it('handles MulterError LIMIT_FILE_SIZE', () => {
    const res = mockRes();
    const err = new multer.MulterError('LIMIT_FILE_SIZE', 'file');
    errorMiddleware(err, {} as Request, res, jest.fn() as NextFunction);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'FILE_TOO_LARGE' })
    );
  });

  it('handles other MulterError', () => {
    const res = mockRes();
    const err = new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'file');
    errorMiddleware(err, {} as Request, res, jest.fn() as NextFunction);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'UPLOAD_ERROR' })
    );
  });

  it('handles INVALID_FILE_TYPE from filter', () => {
    const res = mockRes();
    errorMiddleware(
      new Error('INVALID_FILE_TYPE'),
      {} as Request,
      res,
      jest.fn() as NextFunction
    );
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_FILE_TYPE' })
    );
  });

  it('handles payload too large (413)', () => {
    const res = mockRes();
    const err = Object.assign(new Error('request entity too large'), {
      status: 413,
    });
    errorMiddleware(err, {} as Request, res, jest.fn() as NextFunction);
    expect(res.status).toHaveBeenCalledWith(413);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'PAYLOAD_TOO_LARGE' })
    );
  });

  it('returns 500 for unknown errors', () => {
    const res = mockRes();
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    errorMiddleware(
      new Error('boom'),
      {} as Request,
      res,
      jest.fn() as NextFunction
    );
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Internal server error.' });
    log.mockRestore();
  });

  it('logs a generic message in production for unknown errors', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const res = mockRes();
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    errorMiddleware(
      new Error('boom'),
      {} as Request,
      res,
      jest.fn() as NextFunction
    );
    expect(log).toHaveBeenCalledWith('Internal server error');
    process.env.NODE_ENV = prev;
    log.mockRestore();
  });

  it('returns 500 for non-Error values', () => {
    const res = mockRes();
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    errorMiddleware(
      'not an Error',
      {} as Request,
      res,
      jest.fn() as NextFunction
    );
    expect(res.status).toHaveBeenCalledWith(500);
    log.mockRestore();
  });
});
