import { deleteJson, getJson, putJson } from './client';

export type Profile = { username: string; email: string; hasPicture: boolean };

export function getProfile(signal?: AbortSignal): Promise<Profile> {
  return getJson<Profile>('/api/profile', signal);
}

export function updateProfile(input: { username: string; email: string }): Promise<Profile> {
  return putJson<Profile>('/api/profile', input);
}

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return putJson<void>('/api/profile/password', { currentPassword, newPassword });
}

export function uploadPicture(file: File): Promise<void> {
  const form = new FormData();
  form.append('file', file);
  return putJson<void>('/api/profile/picture', form);
}

export function removePicture(): Promise<void> {
  return deleteJson('/api/profile/picture');
}

export function deleteAccount(password: string): Promise<void> {
  return deleteJson('/api/profile', { password });
}
