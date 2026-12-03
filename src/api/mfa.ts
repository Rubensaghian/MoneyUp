import { getJson, postJson } from './client';

export type MfaStatus = { enabled: boolean };

export function getMfaStatus(signal?: AbortSignal): Promise<MfaStatus> {
  return getJson<MfaStatus>('/api/profile/mfa', signal);
}

/** Emails a code and returns the address it went to. */
export function setupMfa(password: string): Promise<{ email: string }> {
  return postJson('/api/profile/mfa/setup', { password });
}

export function enableMfa(code: string): Promise<void> {
  return postJson<void>('/api/profile/mfa/enable', { code });
}

export function disableMfa(password: string): Promise<void> {
  return postJson<void>('/api/profile/mfa/disable', { password });
}
