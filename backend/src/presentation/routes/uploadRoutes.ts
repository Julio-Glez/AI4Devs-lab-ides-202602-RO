import fs from 'fs';
import path from 'path';
import { Router, Request, Response, NextFunction } from 'express';
import { bufferMatchesUploadMime } from '../../infrastructure/fileSignature';
import { uploadMiddleware } from '../../infrastructure/multerUpload';

export const uploadRouter = Router();

uploadRouter.post(
  '/',
  (req: Request, res: Response, next: NextFunction) => {
    uploadMiddleware.single('file')(req, res, (err: unknown) => {
      if (err) {
        next(err);
        return;
      }
      const file = (req as Request & { file?: Express.Multer.File }).file;
      if (!file) {
        res.status(400).json({
          message: 'File is required.',
          code: 'FILE_REQUIRED',
        });
        return;
      }

      let buffer: Buffer;
      try {
        buffer = fs.readFileSync(file.path);
      } catch {
        res.status(500).json({
          message: 'Could not read uploaded file.',
          code: 'UPLOAD_READ_FAILED',
        });
        return;
      }

      if (!bufferMatchesUploadMime(buffer, file.mimetype)) {
        try {
          fs.unlinkSync(file.path);
        } catch {
          /* ignore */
        }
        res.status(400).json({
          message:
            'File content does not match the declared type. Only PDF and DOCX are allowed.',
          code: 'INVALID_FILE_SIGNATURE',
        });
        return;
      }

      const relativePath = path.join('uploads', file.filename).replace(/\\/g, '/');
      res.status(200).json({
        filePath: relativePath,
        fileType: file.mimetype,
      });
    });
  }
);
