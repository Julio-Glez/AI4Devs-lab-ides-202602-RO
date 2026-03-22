import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { Prisma } from '@prisma/client';
import { app } from '../app';

jest.mock('../prisma', () => ({
  prisma: {
    candidate: {
      create: jest.fn(),
    },
  },
}));

import { prisma } from '../prisma';

describe('GET /', () => {
  it('responds with greeting', async () => {
    const response = await request(app).get('/');
    expect(response.statusCode).toBe(200);
    expect(response.text).toBe('Hola LTI!');
  });
});

describe('POST /candidates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a candidate and returns 201', async () => {
    (prisma.candidate.create as jest.Mock).mockResolvedValue({
      id: 1,
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      phone: null,
      address: null,
    } as never);

    const response = await request(app).post('/candidates').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
    });

    expect(response.statusCode).toBe(201);
    expect(response.body).toMatchObject({
      id: 1,
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
    });
  });

  it('returns 400 when email is invalid', async () => {
    const response = await request(app).post('/candidates').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'not-email',
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBeDefined();
    expect(response.body.code).toBeDefined();
  });

  it('returns 400 on duplicate email', async () => {
    (prisma.candidate.create as jest.Mock).mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique', {
        code: 'P2002',
        clientVersion: 'test',
      })
    );

    const response = await request(app).post('/candidates').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'dup@example.com',
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.code).toBe('DUPLICATE_EMAIL');
  });

  it('creates candidate with nested data and cv', async () => {
    (prisma.candidate.create as jest.Mock).mockResolvedValue({
      id: 2,
      firstName: 'A',
      lastName: 'B',
      email: 'a@b.co',
      phone: '1',
      address: 'Addr',
    } as never);

    const response = await request(app)
      .post('/candidates')
      .send({
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        phone: '1',
        address: 'Addr',
        educations: [
          {
            institution: 'U',
            title: 'T',
            startDate: '2020-01-01',
          },
        ],
        workExperiences: [
          {
            company: 'C',
            position: 'P',
            startDate: '2021-01-01',
          },
        ],
        cv: {
          filePath: 'uploads/123-f.pdf',
          fileType: 'application/pdf',
        },
      });

    expect(response.statusCode).toBe(201);
    expect(prisma.candidate.create).toHaveBeenCalled();
  });
});

describe('POST /upload', () => {
  it('returns 400 when file is missing', async () => {
    const response = await request(app).post('/upload');
    expect(response.statusCode).toBe(400);
    expect(response.body.code).toBe('FILE_REQUIRED');
  });

  it('accepts a PDF upload and returns uploads path', async () => {
    const tmp = path.join(os.tmpdir(), `lti-${Date.now()}.pdf`);
    fs.writeFileSync(tmp, '%PDF-1.4 minimal');

    const response = await request(app).post('/upload').attach('file', tmp);

    fs.unlinkSync(tmp);

    expect(response.statusCode).toBe(200);
    expect(response.body.filePath).toMatch(/^uploads\//);
    expect(response.body.fileType).toBe('application/pdf');
  });

  it('rejects disallowed file type', async () => {
    const tmp = path.join(os.tmpdir(), `lti-${Date.now()}.txt`);
    fs.writeFileSync(tmp, 'plain');

    const response = await request(app).post('/upload').attach('file', tmp);

    fs.unlinkSync(tmp);

    expect(response.statusCode).toBe(400);
    expect(response.body.code).toBe('INVALID_FILE_TYPE');
  });
});
