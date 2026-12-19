export const AUTH_COOKIE_NAME = 'token';
export const OAUTH_STATE_COOKIE_NAME = 'oauth_state';
export const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

/**
 * Shared cookie options ensuring httpOnly, SameSite=Lax, and Secure in production.
 */
export const getAuthCookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});
