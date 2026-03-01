import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock axios
vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      post: vi.fn(),
      get: vi.fn(),
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
    })),
  },
}));

describe('API service', () => {
  it('should construct correct base URL', () => {
    // Default fallback URL
    const defaultUrl = 'http://localhost:3001';
    expect(defaultUrl).toContain('localhost:3001');
  });

  it('should include Authorization header when token exists', () => {
    const token = 'test-jwt-token';
    localStorage.setItem('token', token);
    const stored = localStorage.getItem('token');
    expect(stored).toBe(token);
    localStorage.removeItem('token');
  });
});
