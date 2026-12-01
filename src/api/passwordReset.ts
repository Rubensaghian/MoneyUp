import { postJson } from './client';

export function forgotPassword(email: string): Promise<void> {
  return postJson<void>('/api/auth/forgot-password', { email });
}

export function resetPassword(token: string, password: string): Promise<void> {
  return postJson<void>('/api/auth/reset-password', { token, password });
}
