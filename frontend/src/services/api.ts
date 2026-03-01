const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001';

const getToken = () => localStorage.getItem('token');

async function fetchApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.message || `HTTP ${res.status}`);
  }

  return res.json();
}

// Auth
export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    fetchApi<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  login: (data: { email: string; password: string }) =>
    fetchApi<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Interviews
export const interviewApi = {
  getQuestions: () =>
    fetchApi<{ questions: string[] }>('/interviews/questions'),
  submit: (qa: { question: string; answer: string; order: number }[]) =>
    fetchApi<any>('/interviews/submit', {
      method: 'POST',
      body: JSON.stringify({ qa }),
    }),
  getAll: () =>
    fetchApi<any[]>('/interviews'),
  getOne: (id: string) =>
    fetchApi<any>(`/interviews/${id}`),
};

// Feedback
export const feedbackApi = {
  generate: (interviewId: string) =>
    fetchApi<any>(`/feedback/generate/${interviewId}`, { method: 'POST' }),
  get: (interviewId: string) =>
    fetchApi<any>(`/feedback/${interviewId}`),
  getAll: () =>
    fetchApi<any[]>('/feedback'),
};

export const API_BASE_URL = API_URL;
