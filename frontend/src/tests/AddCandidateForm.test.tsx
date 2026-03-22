import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AddCandidateForm from '../components/AddCandidateForm';
import { candidateService } from '../services/candidateService';
import { fileService } from '../services/fileService';

jest.mock('../services/candidateService', () => ({
  candidateService: {
    createCandidate: jest.fn(),
  },
}));

jest.mock('../services/fileService', () => ({
  fileService: {
    uploadResume: jest.fn(),
  },
}));

const mockedCandidateService = candidateService as jest.Mocked<typeof candidateService>;
const mockedFileService = fileService as jest.Mocked<typeof fileService>;

function renderForm() {
  return render(
    <MemoryRouter>
      <AddCandidateForm />
    </MemoryRouter>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('shows validation errors for empty required fields', async () => {
  renderForm();

  await userEvent.click(screen.getByTestId('submit-add-candidate'));

  expect(await screen.findByText(/first name is required/i)).toBeInTheDocument();
  expect(screen.getByText(/last name is required/i)).toBeInTheDocument();
  expect(screen.getByText(/email is required/i)).toBeInTheDocument();
});

test('shows error for invalid email', async () => {
  renderForm();

  await userEvent.type(screen.getByLabelText(/first name/i), 'Jane');
  await userEvent.type(screen.getByLabelText(/last name/i), 'Doe');
  await userEvent.type(screen.getByLabelText(/^email/i), 'not-an-email');
  await userEvent.click(screen.getByTestId('submit-add-candidate'));

  expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
});

test('rejects oversized CV file', async () => {
  renderForm();

  const file = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'huge.pdf', {
    type: 'application/pdf',
  });
  const input = screen.getByLabelText(/upload cv/i);
  await userEvent.upload(input, file);

  await userEvent.type(screen.getByLabelText(/first name/i), 'Jane');
  await userEvent.type(screen.getByLabelText(/last name/i), 'Doe');
  await userEvent.type(screen.getByLabelText(/^email/i), 'jane@example.com');
  await userEvent.click(screen.getByTestId('submit-add-candidate'));

  expect(
    await screen.findByText(/at most 10 mb/i)
  ).toBeInTheDocument();
  expect(mockedCandidateService.createCandidate).not.toHaveBeenCalled();
});

test('submits candidate and shows success message', async () => {
  mockedCandidateService.createCandidate.mockResolvedValue({
    id: 42,
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane@example.com',
  });

  renderForm();

  await userEvent.type(screen.getByLabelText(/first name/i), 'Jane');
  await userEvent.type(screen.getByLabelText(/last name/i), 'Doe');
  await userEvent.type(screen.getByLabelText(/^email/i), 'jane@example.com');
  await userEvent.click(screen.getByTestId('submit-add-candidate'));

  await waitFor(() => {
    expect(mockedCandidateService.createCandidate).toHaveBeenCalled();
  });

  await waitFor(() => {
    expect(screen.getByTestId('add-candidate-success')).toHaveTextContent(
      /added successfully/i
    );
  });
});

test('shows error when API fails', async () => {
  mockedCandidateService.createCandidate.mockRejectedValue(
    new Error('Unable to reach the server. Check your connection and try again.')
  );

  renderForm();

  await userEvent.type(screen.getByLabelText(/first name/i), 'Jane');
  await userEvent.type(screen.getByLabelText(/last name/i), 'Doe');
  await userEvent.type(screen.getByLabelText(/^email/i), 'jane@example.com');
  await userEvent.click(screen.getByTestId('submit-add-candidate'));

  expect(
    await screen.findByTestId('add-candidate-error')
  ).toHaveTextContent(/unable to reach the server/i);
});

test('uploads CV before creating candidate when file is selected', async () => {
  mockedFileService.uploadResume.mockResolvedValue({
    filePath: '/uploads/cv.pdf',
    fileType: 'application/pdf',
  });
  mockedCandidateService.createCandidate.mockResolvedValue({
    id: 7,
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane@example.com',
  });

  renderForm();

  const file = new File(['%PDF-1.4'], 'resume.pdf', { type: 'application/pdf' });
  await userEvent.upload(screen.getByLabelText(/upload cv/i), file);

  await userEvent.type(screen.getByLabelText(/first name/i), 'Jane');
  await userEvent.type(screen.getByLabelText(/last name/i), 'Doe');
  await userEvent.type(screen.getByLabelText(/^email/i), 'jane@example.com');
  await userEvent.click(screen.getByTestId('submit-add-candidate'));

  await waitFor(() => {
    expect(mockedFileService.uploadResume).toHaveBeenCalledWith(file);
  });
  await waitFor(() => {
    expect(mockedCandidateService.createCandidate).toHaveBeenCalledWith(
      expect.objectContaining({
        cv: { filePath: '/uploads/cv.pdf', fileType: 'application/pdf' },
      })
    );
  });
});
