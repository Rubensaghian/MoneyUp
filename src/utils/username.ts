// Keep in sync with the backend rule (SignupRequest / ProfileUpdateRequest).
const USERNAME = /^[A-Za-z0-9_!-]{3,20}$/;

export const USERNAME_HELP = '3 to 20 characters: letters, numbers, _ ! -';

export function validateUsername(username: string): string {
  return USERNAME.test(username) ? '' : `Username must be ${USERNAME_HELP}.`;
}
