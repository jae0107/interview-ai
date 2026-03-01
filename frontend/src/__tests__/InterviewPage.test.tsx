import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '../hooks/useAuth';

vi.mock('../services/api', () => ({
  interviewApi: {
    getQuestions: vi.fn().mockResolvedValue({
      questions: [
        'Tell me about yourself.',
        'Describe a challenge.',
        'How do you handle conflict?',
        'Describe a debugging experience.',
        'Where do you see yourself in 5 years?',
      ],
    }),
    submit: vi.fn().mockResolvedValue({ _id: 'interview123', status: 'completed' }),
  },
  feedbackApi: {
    generate: vi.fn().mockResolvedValue({ _id: 'feedback123' }),
  },
}));

const mockAuth = {
  user: { id: 'u1', email: 'test@test.com', name: 'Test User' },
  token: 'mock-token',
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  loading: false,
};

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={qc}>
      <AuthContext.Provider value={mockAuth}>
        <MemoryRouter>{children}</MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

import InterviewPage from '../pages/InterviewPage';

describe('InterviewPage', () => {
  it('shows loading spinner initially', () => {
    render(<InterviewPage />, { wrapper });
    expect(document.querySelector('.spinner')).toBeTruthy();
  });

  it('renders first question after loading', async () => {
    render(<InterviewPage />, { wrapper });
    expect(await screen.findByText('Tell me about yourself.')).toBeTruthy();
  });

  it('Next button is disabled when answer is empty', async () => {
    render(<InterviewPage />, { wrapper });
    await screen.findByText('Tell me about yourself.');
    expect(screen.getByText('Next →')).toBeDisabled();
  });

  it('Next button enables after typing', async () => {
    const user = userEvent.setup();
    render(<InterviewPage />, { wrapper });
    await screen.findByText('Tell me about yourself.');
    await user.type(screen.getByPlaceholderText('Type your answer here...'), 'I am a developer');
    expect(screen.getByText('Next →')).not.toBeDisabled();
  });
});
