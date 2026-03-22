import React, { useCallback, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Row,
  Spinner,
} from 'react-bootstrap';
import { candidateService } from '../services/candidateService';
import { fileService } from '../services/fileService';
import type {
  CreateCandidateRequest,
  CreateCandidateResponse,
  CreateEducationRequest,
  CreateWorkExperienceRequest,
} from '../types/candidate';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_CV_BYTES = 10 * 1024 * 1024;
const ALLOWED_CV_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

type RowId = string;

type EducationRow = {
  id: RowId;
  institution: string;
  title: string;
  startDate: string;
  endDate: string;
};

type WorkRow = {
  id: RowId;
  company: string;
  position: string;
  description: string;
  startDate: string;
  endDate: string;
};

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function toIsoOrThrow(local: string, label: string): string {
  if (!local.trim()) {
    throw new Error(`${label} is required.`);
  }
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`${label} has an invalid date.`);
  }
  return d.toISOString();
}

function optionalEndIso(local: string): string | null | undefined {
  if (!local.trim()) return undefined;
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

function isEducationRowEmpty(row: EducationRow): boolean {
  return (
    !row.institution.trim() &&
    !row.title.trim() &&
    !row.startDate.trim() &&
    !row.endDate.trim()
  );
}

function isWorkRowEmpty(row: WorkRow): boolean {
  return (
    !row.company.trim() &&
    !row.position.trim() &&
    !row.description.trim() &&
    !row.startDate.trim() &&
    !row.endDate.trim()
  );
}

const AddCandidateForm: React.FC = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [educationRows, setEducationRows] = useState<EducationRow[]>([]);
  const [workRows, setWorkRows] = useState<WorkRow[]>([]);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const addEducationRow = useCallback(() => {
    setEducationRows((prev) => [
      ...prev,
      {
        id: newId(),
        institution: '',
        title: '',
        startDate: '',
        endDate: '',
      },
    ]);
  }, []);

  const removeEducationRow = useCallback((id: RowId) => {
    setEducationRows((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updateEducationRow = useCallback(
    (id: RowId, patch: Partial<Omit<EducationRow, 'id'>>) => {
      setEducationRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
      );
    },
    []
  );

  const addWorkRow = useCallback(() => {
    setWorkRows((prev) => [
      ...prev,
      {
        id: newId(),
        company: '',
        position: '',
        description: '',
        startDate: '',
        endDate: '',
      },
    ]);
  }, []);

  const removeWorkRow = useCallback((id: RowId) => {
    setWorkRows((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updateWorkRow = useCallback(
    (id: RowId, patch: Partial<Omit<WorkRow, 'id'>>) => {
      setWorkRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
      );
    },
    []
  );

  const validateCv = (file: File | null): string | null => {
    if (!file) return null;
    if (file.size > MAX_CV_BYTES) {
      return 'CV must be a PDF or DOCX file of at most 10 MB.';
    }
    if (!ALLOWED_CV_MIME.has(file.type)) {
      return 'CV must be a PDF or DOCX file.';
    }
    return null;
  };

  const buildEducations = (): CreateEducationRequest[] => {
    const out: CreateEducationRequest[] = [];
    for (const row of educationRows) {
      if (isEducationRowEmpty(row)) continue;
      const partial =
        !!row.institution.trim() ||
        !!row.title.trim() ||
        !!row.startDate.trim() ||
        !!row.endDate.trim();
      if (partial) {
        if (!row.institution.trim() || !row.title.trim() || !row.startDate.trim()) {
          throw new Error(
            'Each education entry must include institution, degree or title, and start date.'
          );
        }
        out.push({
          institution: row.institution.trim(),
          title: row.title.trim(),
          startDate: toIsoOrThrow(row.startDate, 'Education start date'),
          endDate: optionalEndIso(row.endDate) ?? null,
        });
      }
    }
    return out;
  };

  const buildWorkExperiences = (): CreateWorkExperienceRequest[] => {
    const out: CreateWorkExperienceRequest[] = [];
    for (const row of workRows) {
      if (isWorkRowEmpty(row)) continue;
      const partial =
        !!row.company.trim() ||
        !!row.position.trim() ||
        !!row.description.trim() ||
        !!row.startDate.trim() ||
        !!row.endDate.trim();
      if (partial) {
        if (!row.company.trim() || !row.position.trim() || !row.startDate.trim()) {
          throw new Error(
            'Each work experience entry must include company, position, and start date.'
          );
        }
        out.push({
          company: row.company.trim(),
          position: row.position.trim(),
          description: row.description.trim() || null,
          startDate: toIsoOrThrow(row.startDate, 'Work start date'),
          endDate: optionalEndIso(row.endDate) ?? null,
        });
      }
    }
    return out;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSuccessMessage('');
    setFieldErrors({});

    const nextFieldErrors: Record<string, string> = {};
    if (!firstName.trim()) nextFieldErrors.firstName = 'First name is required.';
    if (!lastName.trim()) nextFieldErrors.lastName = 'Last name is required.';
    if (!email.trim()) nextFieldErrors.email = 'Email is required.';
    else if (!EMAIL_REGEX.test(email.trim())) {
      nextFieldErrors.email = 'Enter a valid email address.';
    }

    const cvErr = validateCv(cvFile);
    if (cvErr) {
      nextFieldErrors.cv = cvErr;
    }

    let educations: CreateEducationRequest[] = [];
    let workExperiences: CreateWorkExperienceRequest[] = [];
    try {
      educations = buildEducations();
      workExperiences = buildWorkExperiences();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Validation failed.');
      if (Object.keys(nextFieldErrors).length) setFieldErrors(nextFieldErrors);
      return;
    }

    if (Object.keys(nextFieldErrors).length) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      let cv: CreateCandidateRequest['cv'];
      if (cvFile) {
        const uploaded = await fileService.uploadResume(cvFile);
        cv = {
          filePath: uploaded.filePath,
          fileType: uploaded.fileType,
        };
      }

      const payload: CreateCandidateRequest = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
        ...(educations.length ? { educations } : {}),
        ...(workExperiences.length ? { workExperiences } : {}),
        ...(cv ? { cv } : {}),
      };

      const created: CreateCandidateResponse =
        await candidateService.createCandidate(payload);

      setSuccessMessage(
        `Candidate ${created.firstName} ${created.lastName} was added successfully (ID ${created.id}).`
      );
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setAddress('');
      setEducationRows([]);
      setWorkRows([]);
      setCvFile(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const onCvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setCvFile(file);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.cv;
      return next;
    });
    if (file) {
      const msg = validateCv(file);
      if (msg) setFieldErrors((prev) => ({ ...prev, cv: msg }));
    }
  };

  return (
    <Card data-testid="add-candidate-form">
      <Card.Body>
        <Form noValidate onSubmit={handleSubmit}>
          <fieldset disabled={submitting}>
            <legend className="visually-hidden">Candidate details</legend>

            {successMessage ? (
              <Alert
                variant="success"
                className="mb-3"
                role="status"
                aria-live="polite"
                data-testid="add-candidate-success"
              >
                {successMessage}
              </Alert>
            ) : null}

            {submitError ? (
              <Alert
                variant="danger"
                className="mb-3"
                role="alert"
                aria-live="assertive"
                data-testid="add-candidate-error"
              >
                {submitError}
              </Alert>
            ) : null}

            <h2 className="h5 mb-3">Personal information</h2>
            <Row className="g-3 mb-4">
              <Col md={6}>
                <Form.Group controlId="firstName">
                  <Form.Label>First name *</Form.Label>
                  <Form.Control
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    isInvalid={!!fieldErrors.firstName}
                    autoComplete="given-name"
                    aria-describedby="firstName-feedback"
                  />
                  <Form.Control.Feedback type="invalid" id="firstName-feedback">
                    {fieldErrors.firstName}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group controlId="lastName">
                  <Form.Label>Last name *</Form.Label>
                  <Form.Control
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    isInvalid={!!fieldErrors.lastName}
                    autoComplete="family-name"
                    aria-describedby="lastName-feedback"
                  />
                  <Form.Control.Feedback type="invalid" id="lastName-feedback">
                    {fieldErrors.lastName}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group controlId="email">
                  <Form.Label>Email *</Form.Label>
                  <Form.Control
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    isInvalid={!!fieldErrors.email}
                    autoComplete="email"
                    aria-describedby="email-feedback"
                  />
                  <Form.Control.Feedback type="invalid" id="email-feedback">
                    {fieldErrors.email}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group controlId="phone">
                  <Form.Label>Phone</Form.Label>
                  <Form.Control
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                  />
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group controlId="address">
                  <Form.Label>Address</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    autoComplete="street-address"
                  />
                </Form.Group>
              </Col>
            </Row>

            <h2 className="h5 mb-3">Education</h2>
            {educationRows.map((row, index) => (
              <Card key={row.id} className="mb-3 bg-light">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-semibold">Education {index + 1}</span>
                    <Button
                      type="button"
                      variant="outline-danger"
                      size="sm"
                      onClick={() => removeEducationRow(row.id)}
                      aria-label={`Remove education ${index + 1}`}
                    >
                      Remove
                    </Button>
                  </div>
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Institution *</Form.Label>
                        <Form.Control
                          value={row.institution}
                          onChange={(e) =>
                            updateEducationRow(row.id, {
                              institution: e.target.value,
                            })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Degree or title *</Form.Label>
                        <Form.Control
                          value={row.title}
                          onChange={(e) =>
                            updateEducationRow(row.id, { title: e.target.value })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Start *</Form.Label>
                        <Form.Control
                          type="datetime-local"
                          value={row.startDate}
                          onChange={(e) =>
                            updateEducationRow(row.id, {
                              startDate: e.target.value,
                            })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>End</Form.Label>
                        <Form.Control
                          type="datetime-local"
                          value={row.endDate}
                          onChange={(e) =>
                            updateEducationRow(row.id, {
                              endDate: e.target.value,
                            })
                          }
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            ))}
            <Button
              type="button"
              variant="outline-secondary"
              className="mb-4"
              onClick={addEducationRow}
              data-testid="add-education-row"
            >
              Add education
            </Button>

            <h2 className="h5 mb-3">Work experience</h2>
            {workRows.map((row, index) => (
              <Card key={row.id} className="mb-3 bg-light">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-semibold">Role {index + 1}</span>
                    <Button
                      type="button"
                      variant="outline-danger"
                      size="sm"
                      onClick={() => removeWorkRow(row.id)}
                      aria-label={`Remove work experience ${index + 1}`}
                    >
                      Remove
                    </Button>
                  </div>
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Company *</Form.Label>
                        <Form.Control
                          value={row.company}
                          onChange={(e) =>
                            updateWorkRow(row.id, { company: e.target.value })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Position *</Form.Label>
                        <Form.Control
                          value={row.position}
                          onChange={(e) =>
                            updateWorkRow(row.id, { position: e.target.value })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col xs={12}>
                      <Form.Group>
                        <Form.Label>Description</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          value={row.description}
                          onChange={(e) =>
                            updateWorkRow(row.id, {
                              description: e.target.value,
                            })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Start *</Form.Label>
                        <Form.Control
                          type="datetime-local"
                          value={row.startDate}
                          onChange={(e) =>
                            updateWorkRow(row.id, { startDate: e.target.value })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>End</Form.Label>
                        <Form.Control
                          type="datetime-local"
                          value={row.endDate}
                          onChange={(e) =>
                            updateWorkRow(row.id, { endDate: e.target.value })
                          }
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            ))}
            <Button
              type="button"
              variant="outline-secondary"
              className="mb-4"
              onClick={addWorkRow}
              data-testid="add-work-row"
            >
              Add work experience
            </Button>

            <h2 className="h5 mb-3">CV</h2>
            <Form.Group controlId="cv" className="mb-4">
              <Form.Label>Upload CV (PDF or DOCX, max 10 MB)</Form.Label>
              <Form.Control
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={onCvChange}
                isInvalid={!!fieldErrors.cv}
                aria-describedby="cv-feedback"
              />
              <Form.Control.Feedback type="invalid" id="cv-feedback">
                {fieldErrors.cv}
              </Form.Control.Feedback>
            </Form.Group>

            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              data-testid="submit-add-candidate"
            >
              {submitting ? (
                <>
                  <Spinner
                    as="span"
                    animation="border"
                    size="sm"
                    role="status"
                    className="me-2"
                    aria-hidden
                  />
                  Submitting…
                </>
              ) : (
                'Save candidate'
              )}
            </Button>
          </fieldset>
        </Form>
      </Card.Body>
    </Card>
  );
};

export default AddCandidateForm;
