import { OAuth2Client } from 'google-auth-library';

export const isGoogleOAuthConfigured = () =>
  Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );

export const getGoogleCallbackUrl = () => {
  if (process.env.GOOGLE_CALLBACK_URL?.trim()) {
    return process.env.GOOGLE_CALLBACK_URL.trim();
  }
  return process.env.VERCEL === '1'
    ? 'https://campus-hire-ai-c52b.vercel.app/api/auth/google/callback'
    : 'http://localhost:5000/api/auth/google/callback';
};

export const createGoogleOAuthClient = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    const error = new Error('Google OAuth is not configured on the server.');
    error.statusCode = 503;
    throw error;
  }

  return new OAuth2Client(clientId, clientSecret, getGoogleCallbackUrl());
};

/**
 * Builds the Google OAuth 2.0 consent URL with CSRF state.
 */
export const buildGoogleAuthUrl = (state, client = createGoogleOAuthClient()) =>
  client.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    state,
    prompt: 'select_account',
  });

/**
 * Verifies a Google ID token and enforces verified account & email claims.
 */
export const verifyGoogleIdToken = async (
  idToken,
  client = createGoogleOAuthClient()
) => {
  const audience = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!audience) {
    const error = new Error('Google OAuth client ID is not configured.');
    error.statusCode = 503;
    throw error;
  }

  const ticket = await client.verifyIdToken({
    idToken,
    audience,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    const error = new Error('Invalid Google account payload.');
    error.statusCode = 401;
    throw error;
  }

  if (payload.email_verified !== true) {
    const error = new Error(
      'Google account email is not verified. Please verify your email with Google first.'
    );
    error.statusCode = 403;
    throw error;
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase().trim(),
    name: (payload.name || payload.email.split('@')[0]).trim(),
    avatar: payload.picture || '',
  };
};

/**
 * Exchanges a Google authorization code for tokens and verifies the resulting ID token.
 */
export const exchangeAndVerifyGoogleCode = async (
  code,
  client = createGoogleOAuthClient()
) => {
  const { tokens } = await client.getToken(code);
  if (!tokens?.id_token) {
    const error = new Error('Google did not return an ID token.');
    error.statusCode = 401;
    throw error;
  }

  return verifyGoogleIdToken(tokens.id_token, client);
};
