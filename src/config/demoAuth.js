export const DEMO_USERNAME = 'teknisyen';
export const DEMO_PASSWORD = 'netops123';

/**
 * Validates local educational demo credentials.
 * Username is trimmed; password is compared exactly (not trimmed).
 * This is not production-grade authentication.
 */
export function validateDemoCredentials(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') {
    return { ok: false, reason: 'invalid_type' };
  }

  const trimmedUsername = username.trim();

  if (!trimmedUsername) {
    return { ok: false, reason: 'empty_username' };
  }

  if (password.length === 0) {
    return { ok: false, reason: 'empty_password' };
  }

  if (
    trimmedUsername !== DEMO_USERNAME ||
    password !== DEMO_PASSWORD
  ) {
    return { ok: false, reason: 'invalid_credentials' };
  }

  return { ok: true, reason: 'ok' };
}
