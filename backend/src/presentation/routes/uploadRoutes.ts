import path from 'path';
import { Router, Request, Response, NextFunction } from 'express';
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
      const relativePath = path.join('uploads', file.filename).replace(/\\/g, '/');
      res.status(200).json({
        filePath: relativePath,
        fileType: file.mimetype,
      });
    });
  }
);
