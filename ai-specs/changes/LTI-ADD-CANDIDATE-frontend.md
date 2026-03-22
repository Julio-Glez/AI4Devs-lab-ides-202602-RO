# Frontend Implementation: LTI-ADD-CANDIDATE (Add Candidate UI)

## Summary

Implemented the recruiter flow to add candidates: dashboard entry point, add-candidate page with validated form (personal data, repeatable education and work experience, optional CV upload via upload-then-create), success and error feedback, and Jest/RTL tests.

## Code locations

- Routes: `frontend/src/App.tsx`
- Pages: `frontend/src/pages/RecruiterDashboard.tsx`, `frontend/src/pages/AddCandidatePage.tsx`
- Form: `frontend/src/components/AddCandidateForm.tsx`
- Services: `frontend/src/services/apiClient.ts`, `fileService.ts`, `candidateService.ts`, `httpErrorMessage.ts`
- Types: `frontend/src/types/candidate.ts`
- Tests: `frontend/src/tests/App.test.tsx`, `frontend/src/tests/AddCandidateForm.test.tsx`
- Local API URL example: `frontend/env.sample`

## API contract

Aligned with `ai-specs/specs/api-spec.yml`: `POST /upload` (multipart `file`), then `POST /candidates` with JSON including optional `cv: { filePath, fileType }`.

## Documentation updated

- `ai-specs/specs/development_guide.md` — frontend env, routes, testing commands
- `ai-specs/specs/frontend-standards.mdc` — project structure and route table
- `ai-specs/specs/api-spec.yml` — development server URL note for local sample backend

## Branch

`feature/LTI-ADD-CANDIDATE-frontend`
