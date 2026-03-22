import { Prisma } from '@prisma/client';
import { createCandidate } from '../application/candidate/createCandidate';

jest.mock('../prisma', () => ({
  prisma: {
    candidate: {
      create: jest.fn(),
    },
  },
}));

import { prisma } from '../prisma';

describe('createCandidate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('maps P2002 to duplicate email error', async () => {
    (prisma.candidate.create as jest.Mock).mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique', {
        code: 'P2002',
        clientVersion: '0',
      })
    );

    await expect(
      createCandidate({
        firstName: 'A',
        lastName: 'B',
        email: 'dup@example.com',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'DUPLICATE_EMAIL',
    });
  });

  it('rethrows unexpected database errors', async () => {
    (prisma.candidate.create as jest.Mock).mockRejectedValue(new Error('db down'));

    await expect(
      createCandidate({
        firstName: 'A',
        lastName: 'B',
        email: 'ok@example.com',
      })
    ).rejects.toThrow('db down');
  });

  it('maps P2021 to schema not applied', async () => {
    (prisma.candidate.create as jest.Mock).mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Table', {
        code: 'P2021',
        clientVersion: '0',
      })
    );

    await expect(
      createCandidate({
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
      })
    ).rejects.toMatchObject({
      statusCode: 503,
      code: 'SCHEMA_NOT_APPLIED',
    });
  });

  it('maps PrismaClientInitializationError to connection message', async () => {
    (prisma.candidate.create as jest.Mock).mockRejectedValue(
      new Prisma.PrismaClientInitializationError('conn', '0')
    );

    await expect(
      createCandidate({
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
      })
    ).rejects.toMatchObject({
      statusCode: 503,
      code: 'DB_CONNECTION_FAILED',
    });
  });
});
