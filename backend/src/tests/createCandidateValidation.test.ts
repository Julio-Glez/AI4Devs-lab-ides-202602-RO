import path from 'path';
import { validateCreateCandidatePayload } from '../application/validation/createCandidateValidation';

const cwd = path.resolve(__dirname, '..', '..');

describe('validateCreateCandidatePayload', () => {
  it('accepts minimal valid payload', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane@example.com',
      },
      cwd
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.educations).toEqual([]);
      expect(r.value.workExperiences).toEqual([]);
      expect(r.value.cv).toBeNull();
    }
  });

  it('rejects non-object body', () => {
    const r = validateCreateCandidatePayload(null, cwd);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/JSON object/);
  });

  it('rejects missing required fields', () => {
    const r = validateCreateCandidatePayload({ firstName: 'A' }, cwd);
    expect(r.ok).toBe(false);
  });

  it('rejects invalid email', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'bad',
      },
      cwd
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/email format/i);
  });

  it('validates nested education and dates', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        educations: [
          {
            institution: 'Uni',
            title: 'BS',
            startDate: '2020-01-01',
            endDate: '2024-01-01',
          },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(true);
  });

  it('rejects education end before start', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        educations: [
          {
            institution: 'Uni',
            title: 'BS',
            startDate: '2024-01-01',
            endDate: '2020-01-01',
          },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects invalid education startDate', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        educations: [
          {
            institution: 'Uni',
            title: 'BS',
            startDate: 'not-a-date',
          },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('validates work experience', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        workExperiences: [
          {
            company: 'Co',
            position: 'Dev',
            startDate: '2021-06-01',
            description: '  ',
          },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(true);
  });

  it('rejects partial cv', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        cv: { filePath: 'uploads/x.pdf' },
      },
      cwd
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
  });

  it('accepts cv with safe path under uploads', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        cv: {
          filePath: 'uploads/123-doc.pdf',
          fileType: 'application/pdf',
        },
      },
      cwd
    );
    expect(r.ok).toBe(true);
  });

  it('rejects cv path traversal', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        cv: {
          filePath: 'uploads/../secret.pdf',
          fileType: 'application/pdf',
        },
      },
      cwd
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('INVALID_CV_PATH');
  });

  it('rejects invalid cv mime', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        cv: {
          filePath: 'uploads/ok.pdf',
          fileType: 'image/png',
        },
      },
      cwd
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('INVALID_CV_MIME');
  });

  it('rejects overly long first name', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'x'.repeat(101),
        lastName: 'B',
        email: 'a@b.co',
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects education missing institution', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        educations: [{ institution: '', title: 'T', startDate: '2020-01-01' }],
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects invalid education endDate', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        educations: [
          {
            institution: 'U',
            title: 'T',
            startDate: '2020-01-01',
            endDate: 'not-a-date',
          },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects work missing company', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        workExperiences: [
          { company: '', position: 'P', startDate: '2020-01-01' },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects work end before start', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        workExperiences: [
          {
            company: 'C',
            position: 'P',
            startDate: '2024-01-01',
            endDate: '2020-01-01',
          },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects work description that is too long', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        workExperiences: [
          {
            company: 'C',
            position: 'P',
            startDate: '2020-01-01',
            description: 'x'.repeat(3000),
          },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects invalid work endDate', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        workExperiences: [
          {
            company: 'C',
            position: 'P',
            startDate: '2020-01-01',
            endDate: 'bad',
          },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects email that is too long', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: `${'a'.repeat(252)}@b.co`,
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects phone that is too long', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        phone: '1'.repeat(60),
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects address that is too long', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        address: 'x'.repeat(3000),
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects education institution line too long', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        educations: [
          {
            institution: 'x'.repeat(300),
            title: 'T',
            startDate: '2020-01-01',
          },
        ],
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });

  it('rejects cv with only empty fields object', () => {
    const r = validateCreateCandidatePayload(
      {
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.co',
        cv: { filePath: '', fileType: '' },
      },
      cwd
    );
    expect(r.ok).toBe(false);
  });
});
