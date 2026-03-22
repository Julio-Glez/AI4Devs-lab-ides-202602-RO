import { Prisma } from '@prisma/client';
import { prisma } from '../../prisma';
import type { CandidateCreatedDto } from '../dto/createCandidate.dto';
import { AppHttpError } from '../errors';
import {
  validateCreateCandidatePayload,
  type ValidatedCreateCandidateInput,
} from '../validation/createCandidateValidation';

function toPrismaInput(
  data: ValidatedCreateCandidateInput
): Prisma.CandidateCreateInput {
  const input: Prisma.CandidateCreateInput = {
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone,
    address: data.address,
  };

  if (data.educations.length > 0) {
    input.educations = {
      create: data.educations.map((e) => ({
        institution: e.institution,
        title: e.title,
        startDate: e.startDate,
        endDate: e.endDate,
      })),
    };
  }

  if (data.workExperiences.length > 0) {
    input.workExperiences = {
      create: data.workExperiences.map((w) => ({
        company: w.company,
        position: w.position,
        description: w.description,
        startDate: w.startDate,
        endDate: w.endDate,
      })),
    };
  }

  if (data.cv) {
    input.resumes = {
      create: [
        {
          filePath: data.cv.filePath,
          fileType: data.cv.fileType,
        },
      ],
    };
  }

  return input;
}

export async function createCandidate(
  body: unknown,
  cwd: string = process.cwd()
): Promise<CandidateCreatedDto> {
  const validated = validateCreateCandidatePayload(body, cwd);
  if (!validated.ok) {
    throw new AppHttpError(400, validated.message, validated.code);
  }

  try {
    const created = await prisma.candidate.create({
      data: toPrismaInput(validated.value),
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        address: true,
      },
    });
    return created;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new AppHttpError(
        400,
        'A candidate with this email already exists.',
        'DUPLICATE_EMAIL'
      );
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
    ) {
      throw new AppHttpError(
        503,
        'The database schema is not applied. From the backend folder run: npx prisma db push',
        'SCHEMA_NOT_APPLIED'
      );
    }
    if (error instanceof Prisma.PrismaClientInitializationError) {
      throw new AppHttpError(
        503,
        'Cannot connect to the database. Start PostgreSQL (e.g. docker-compose up -d from the project root) and check DATABASE_URL in backend/.env.',
        'DB_CONNECTION_FAILED'
      );
    }
    throw error;
  }
}
