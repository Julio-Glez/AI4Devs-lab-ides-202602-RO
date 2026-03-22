import cors from 'cors';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { Prisma } from '@prisma/client';
import { prisma } from './prisma';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ALLOWED_UPLOAD_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const uploadRoot = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadRoot);
  },
  filename: (_req, file, cb) => {
    const safe = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_UPLOAD_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FILE_TYPE'));
    }
  },
});

export const app = express();

app.use(cors({ origin: true, credentials: true }));

app.use(express.json());

app.get('/', (_req, res) => {
  res.send('Hola LTI!');
});

app.post('/upload', (req, res, next) => {
  upload.single('file')(req, res, (err: unknown) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            message: 'File is too large. Maximum size is 10 MB.',
          });
        }
        return res.status(400).json({ message: err.message });
      }
      if (err instanceof Error && err.message === 'INVALID_FILE_TYPE') {
        return res.status(400).json({
          message: 'Invalid file type. Only PDF and DOCX are allowed.',
        });
      }
      return next(err);
    }
    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file) {
      return res.status(400).json({ message: 'File is required.' });
    }
    const relativePath = path.join('uploads', file.filename).replace(/\\/g, '/');
    return res.status(200).json({
      filePath: relativePath,
      fileType: file.mimetype,
    });
  });
});

type CreateEducationBody = {
  institution: string;
  title: string;
  startDate: string;
  endDate?: string | null;
};

type CreateWorkBody = {
  company: string;
  position: string;
  description?: string | null;
  startDate: string;
  endDate?: string | null;
};

type CreateCandidateBody = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  address?: string | null;
  educations?: CreateEducationBody[];
  workExperiences?: CreateWorkBody[];
  cv?: { filePath: string; fileType: string };
};

app.post(
  '/candidates',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as CreateCandidateBody;
      const firstName = body.firstName?.trim();
      const lastName = body.lastName?.trim();
      const email = body.email?.trim();

      if (!firstName || !lastName || !email) {
        return res.status(400).json({
          message: 'firstName, lastName, and email are required.',
        });
      }
      if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({ message: 'Invalid email format.' });
      }

      const educations = body.educations ?? [];
      const workExperiences = body.workExperiences ?? [];

      for (const e of educations) {
        if (!e.institution?.trim() || !e.title?.trim() || !e.startDate) {
          return res.status(400).json({
            message:
              'Each education entry must include institution, title, and startDate.',
          });
        }
      }
      for (const w of workExperiences) {
        if (!w.company?.trim() || !w.position?.trim() || !w.startDate) {
          return res.status(400).json({
            message:
              'Each work experience entry must include company, position, and startDate.',
          });
        }
      }

      const data: Prisma.CandidateCreateInput = {
        firstName,
        lastName,
        email,
        phone: body.phone?.trim() || null,
        address: body.address?.trim() || null,
      };

      if (educations.length > 0) {
        data.educations = {
          create: educations.map((e) => ({
            institution: e.institution.trim(),
            title: e.title.trim(),
            startDate: new Date(e.startDate),
            endDate: e.endDate ? new Date(e.endDate) : null,
          })),
        };
      }

      if (workExperiences.length > 0) {
        data.workExperiences = {
          create: workExperiences.map((w) => ({
            company: w.company.trim(),
            position: w.position.trim(),
            description: w.description?.trim() || null,
            startDate: new Date(w.startDate),
            endDate: w.endDate ? new Date(w.endDate) : null,
          })),
        };
      }

      if (body.cv?.filePath && body.cv?.fileType) {
        data.resumes = {
          create: [
            {
              filePath: body.cv.filePath,
              fileType: body.cv.fileType,
            },
          ],
        };
      }

      const created = await prisma.candidate.create({
        data,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          address: true,
        },
      });

      return res.status(201).json(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return res.status(400).json({
          message: 'A candidate with this email already exists.',
        });
      }
      return next(error);
    }
  }
);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error.' });
});
