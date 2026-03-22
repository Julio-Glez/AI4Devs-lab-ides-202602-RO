import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';

test('renders recruiter dashboard with add candidate action', () => {
  render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>
  );
  expect(screen.getByRole('heading', { name: /recruiter dashboard/i })).toBeInTheDocument();
  expect(screen.getByTestId('dashboard-add-candidate')).toBeInTheDocument();
});
