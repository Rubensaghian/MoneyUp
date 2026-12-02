import { getJson, postJson } from './client';

export type MfaStatus = { enabled: boolean; recoveryCodesRemaining: number };
type RecoveryCodes = { recoveryCodes: string[] };

export function getMfaStatus(signal?: AbortSignal): Promise<MfaStatus> {
  return getJson<MfaStatus>('/api/profile/mfa', signal);
}

export function setupMfa(password: string): Promise<{ secret: string; otpauthUri: string }> {
  return postJson('/api/profile/mfa/setup', { password });
}

export function enableMfa(code: string): Promise<RecoveryCodes> {
  return postJson<RecoveryCodes>('/api/profile/mfa/enable', { code });
}

export function disableMfa(password: string, code: string): Promise<void> {
  return postJson<void>('/api/profile/mfa/disable', { password, code });
}

export function regenerateRecoveryCodes(password: string, code: string): Promise<RecoveryCodes> {
  return postJson<RecoveryCodes>('/api/profile/mfa/recovery-codes', { password, code });
}
