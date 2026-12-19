export const AUTH_COOKIE_NAME = 'token';
export const OAUTH_STATE_COOKIE_NAME = 'oauth_state';
export const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

/**
 * Shared cookie options ensuring httpOnly, Secure in production/Vercel, and
 * SameSite=None in cross-origin HTTPS production (Lax in local HTTP dev).
 */
export const getAuthCookieOptions = () => {
  const isProduction =
    process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  const configuredSameSite = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  const sameSite =
    configuredSameSite === 'lax' ||
    configuredSameSite === 'strict' ||
    configuredSameSite === 'none'
      ? configuredSameSite
      : isProduction
      ? 'none'
      : 'lax';

  return {
    httpOnly: true,
    sameSite,
    secure: isProduction || sameSite === 'none',
    path: '/',
  };
};
