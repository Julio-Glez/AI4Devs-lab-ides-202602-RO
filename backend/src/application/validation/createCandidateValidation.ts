import { ALLOWED_UPLOAD_MIMES } from '../../constants/upload';
import { isSafeUploadsRelativePath } from '../../infrastructure/cvPathValidation';
import type {
  CreateCandidateBody,
  CreateEducationBody,
  CreateWorkBody,
} from '../dto/createCandidate.dto';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MAX_NAME = 100;
const MAX_EMAIL = 255;
const MAX_PHONE = 50;
const MAX_ADDRESS = 2000;
const MAX_LINE = 255;

export type ValidatedEducation = {
  institution: string;
  title: string;
  startDate: Date;
  endDate: Date | null;
};

export type ValidatedWork = {
  company: string;
  position: string;
  description: string | null;
  startDate: Date;
  endDate: Date | null;
};

export type ValidatedCreateCandidateInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  address: string | null;
  educations: ValidatedEducation[];
  workExperiences: ValidatedWork[];
  cv: { filePath: string; fileType: string } | null;
};

export type ValidationFailure = {
  ok: false;
  message: string;
  code: string;
};

export type ValidationSuccess = { ok: true; value: ValidatedCreateCandidateInput };

export type ValidationResult = ValidationFailure | ValidationSuccess;

function fail(message: string, code = 'VALIDATION_ERROR'): ValidationFailure {
  return { ok: false, message, code };
}

function parseRequiredDateString(
  label: string,
  raw: string | undefined
): Date | ValidationFailure {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return fail(`${label} is required.`);
  }
  const d = new Date(String(raw));
  if (isNaN(d.getTime())) {
    return fail(`Invalid ${label}.`);
  }
  return d;
}

function parseOptionalEndDate(
  raw: string | null | undefined,
  label: string
): Date | null | ValidationFailure {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return null;
  }
  const d = new Date(String(raw));
  if (isNaN(d.getTime())) {
    return fail(`Invalid ${label}.`);
  }
  return d;
}

function validateEducation(
  e: CreateEducationBody,
  index: number
): ValidatedEducation | ValidationFailure {
  const institution = e.institution?.trim() ?? '';
  const title = e.title?.trim() ?? '';
  if (!institution || !title) {
    return fail(
      `Education entry ${index + 1}: institution and title are required.`
    );
  }
  if (institution.length > MAX_LINE || title.length > MAX_LINE) {
    return fail(`Education entry ${index + 1}: institution or title is too long.`);
  }

  const startDate = parseRequiredDateString(
    `Education entry ${index + 1} startDate`,
    e.startDate
  );
  if ('ok' in startDate && startDate.ok === false) return startDate;
  const start = startDate as Date;

  const endOrErr = parseOptionalEndDate(e.endDate, `Education entry ${index + 1} endDate`);
  if (endOrErr && typeof endOrErr === 'object' && 'ok' in endOrErr && !endOrErr.ok) {
    return endOrErr as ValidationFailure;
  }
  const endDate = endOrErr as Date | null;
  if (endDate !== null && endDate < start) {
    return fail(`Education entry ${index + 1}: endDate must be on or after startDate.`);
  }

  return {
    institution,
    title,
    startDate: start,
    endDate,
  };
}

function validateWork(
  w: CreateWorkBody,
  index: number
): ValidatedWork | ValidationFailure {
  const company = w.company?.trim() ?? '';
  const position = w.position?.trim() ?? '';
  if (!company || !position) {
    return fail(
      `Work experience entry ${index + 1}: company and position are required.`
    );
  }
  if (company.length > MAX_LINE || position.length > MAX_LINE) {
    return fail(
      `Work experience entry ${index + 1}: company or position is too long.`
    );
  }
  const description =
    w.description !== undefined && w.description !== null
      ? String(w.description).trim() || null
      : null;
  if (description && description.length > MAX_ADDRESS) {
    return fail(`Work experience entry ${index + 1}: description is too long.`);
  }

  const startDate = parseRequiredDateString(
    `Work entry ${index + 1} startDate`,
    w.startDate
  );
  if ('ok' in startDate && startDate.ok === false) return startDate;
  const start = startDate as Date;

  const endOrErr = parseOptionalEndDate(w.endDate, `Work entry ${index + 1} endDate`);
  if (endOrErr && typeof endOrErr === 'object' && 'ok' in endOrErr && !endOrErr.ok) {
    return endOrErr as ValidationFailure;
  }
  const endDate = endOrErr as Date | null;
  if (endDate !== null && endDate < start) {
    return fail(`Work experience entry ${index + 1}: endDate must be on or after startDate.`);
  }

  return {
    company,
    position,
    description,
    startDate: start,
    endDate,
  };
}

function validateCv(
  cv: CreateCandidateBody['cv'],
  cwd: string
): { filePath: string; fileType: string } | null | ValidationFailure {
  if (cv === undefined || cv === null) {
    return null;
  }
  const fp = cv.filePath?.trim();
  const ft = cv.fileType?.trim();
  const hasPath = Boolean(fp);
  const hasType = Boolean(ft);
  if (!hasPath && !hasType) {
    return fail('cv must include both filePath and fileType when provided.', 'VALIDATION_ERROR');
  }
  if (!hasPath || !hasType) {
    return fail('cv must include both filePath and fileType.', 'VALIDATION_ERROR');
  }
  if (!isSafeUploadsRelativePath(fp!, cwd)) {
    return fail('cv.filePath must be a path under uploads/.', 'INVALID_CV_PATH');
  }
  if (!ALLOWED_UPLOAD_MIMES.has(ft!)) {
    return fail('cv.fileType must be PDF or DOCX.', 'INVALID_CV_MIME');
  }
  return { filePath: fp!, fileType: ft! };
}

export function validateCreateCandidatePayload(
  input: unknown,
  cwd: string = process.cwd()
): ValidationResult {
  if (input === null || typeof input !== 'object') {
    return fail('Request body must be a JSON object.');
  }
  const body = input as CreateCandidateBody;

  const firstName = body.firstName?.trim() ?? '';
  const lastName = body.lastName?.trim() ?? '';
  const email = body.email?.trim() ?? '';

  if (!firstName || !lastName || !email) {
    return fail('firstName, lastName, and email are required.');
  }
  if (firstName.length > MAX_NAME || lastName.length > MAX_NAME) {
    return fail('firstName or lastName is too long.');
  }
  if (email.length > MAX_EMAIL) {
    return fail('email is too long.');
  }
  if (!EMAIL_REGEX.test(email)) {
    return fail('Invalid email format.');
  }

  const phone =
    body.phone !== undefined && body.phone !== null
      ? String(body.phone).trim() || null
      : null;
  if (phone && phone.length > MAX_PHONE) {
    return fail('phone is too long.');
  }

  const address =
    body.address !== undefined && body.address !== null
      ? String(body.address).trim() || null
      : null;
  if (address && address.length > MAX_ADDRESS) {
    return fail('address is too long.');
  }

  const educations = Array.isArray(body.educations) ? body.educations : [];
  const workExperiences = Array.isArray(body.workExperiences)
    ? body.workExperiences
    : [];

  const validatedEducations: ValidatedEducation[] = [];
  for (let i = 0; i < educations.length; i++) {
    const ve = validateEducation(educations[i], i);
    if ('ok' in ve && ve.ok === false) return ve;
    validatedEducations.push(ve as ValidatedEducation);
  }

  const validatedWork: ValidatedWork[] = [];
  for (let i = 0; i < workExperiences.length; i++) {
    const vw = validateWork(workExperiences[i], i);
    if ('ok' in vw && vw.ok === false) return vw;
    validatedWork.push(vw as ValidatedWork);
  }

  const cvResult = validateCv(body.cv, cwd);
  if (cvResult && 'ok' in cvResult && cvResult.ok === false) {
    return cvResult;
  }

  const cv: { filePath: string; fileType: string } | null =
    cvResult === null ? null : (cvResult as { filePath: string; fileType: string });

  return {
    ok: true,
    value: {
      firstName,
      lastName,
      email,
      phone,
      address,
      educations: validatedEducations,
      workExperiences: validatedWork,
      cv,
    },
  };
}
