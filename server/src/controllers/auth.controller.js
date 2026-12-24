import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import {
  buildGoogleAuthUrl,
  exchangeAndVerifyGoogleCode,
  isGoogleOAuthConfigured,
  verifyGoogleIdToken,
} from '../services/oauth.service.js';
import {
  AUTH_COOKIE_MAX_AGE_MS,
  AUTH_COOKIE_NAME,
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_MAX_AGE_MS,
  getAuthCookieOptions,
} from '../utils/authCookie.js';

const SALT_ROUNDS = 10;

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  authProvider: user.authProvider,
  isVerified: user.isVerified,
  avatar: user.avatar || '',
  premiumScanCredits: user.premiumScanCredits ?? 0,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const signAuthToken = (user) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

const attachAuthCookie = (res, user) => {
  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getAuthCookieOptions(),
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
  });
};

const getClientBaseUrl = () => {
  if (process.env.CLIENT_URL?.trim()) {
    return process.env.CLIENT_URL.trim().replace(/\/+$/, '');
  }
  return process.env.VERCEL === '1'
    ? 'https://campus-hire-ai-c52b.vercel.app'
    : 'http://localhost:5173';
};

const redirectLoginWithError = (res, message) => {
  const target = `${getClientBaseUrl()}/login?error=${encodeURIComponent(message)}`;
  return res.redirect(target);
};

const timingSafeEqualStrings = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Finds or registers a verified Google OAuth user without escalating privileges.
 */
export const upsertGoogleUser = async ({ googleId, email, name, avatar }) => {
  let user = await User.findOne({
    $or: [{ googleId }, { email }],
  });

  if (user) {
    let changed = false;
    if (!user.googleId) {
      user.googleId = googleId;
      changed = true;
    }
    if (!user.isVerified) {
      user.isVerified = true;
      changed = true;
    }
    if (avatar && user.avatar !== avatar) {
      user.avatar = avatar;
      changed = true;
    }
    if (changed) {
      await user.save();
    }
    return user;
  }

  return User.create({
    name,
    email,
    googleId,
    authProvider: 'google',
    isVerified: true,
    avatar,
    role: 'student',
  });
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role = 'student', adminInviteCode } = req.body;

    let assignedRole = 'student';
    if (role === 'admin') {
      const configuredInviteCode = process.env.ADMIN_INVITE_CODE?.trim();
      if (!configuredInviteCode) {
        return res.status(403).json({
          message: 'Admin registration is disabled on this server.',
        });
      }
      if (
        !adminInviteCode ||
        !timingSafeEqualStrings(adminInviteCode, configuredInviteCode)
      ) {
        return res.status(403).json({
          message: 'Invalid admin invite code.',
        });
      }
      assignedRole = 'admin';
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: assignedRole,
      authProvider: 'local',
      isVerified: assignedRole === 'admin',
    });

    attachAuthCookie(res, user);

    return res.status(201).json({
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password, portal } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    if (!user.passwordHash) {
      return res.status(401).json({
        message: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    if (portal === 'admin' && user.role !== 'admin') {
      return res.status(403).json({
        message: 'This account does not have Admin privileges.',
      });
    }

    attachAuthCookie(res, user);

    return res.status(200).json({
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = (_req, res) => {
  const cookieOpts = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, cookieOpts);
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, cookieOpts);

  return res.status(200).json({
    message: 'Logged out successfully.',
  });
};

export const getMe = (req, res) => {
  return res.status(200).json({
    user: sanitizeUser(req.user),
  });
};

export const initiateGoogleAuth = (req, res) => {
  if (!isGoogleOAuthConfigured()) {
    const wantsJson = req.headers.accept?.includes('application/json');
    if (wantsJson) {
      return res.status(503).json({
        message:
          'Google OAuth is not configured on the server. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
      });
    }
    return redirectLoginWithError(
      res,
      'Google OAuth is not configured on the server yet.'
    );
  }

  const state = crypto.randomBytes(32).toString('hex');
  res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
    ...getAuthCookieOptions(),
    maxAge: OAUTH_STATE_MAX_AGE_MS,
  });

  const authUrl = buildGoogleAuthUrl(state);
  return res.redirect(authUrl);
};

export const handleGoogleCallback = async (req, res) => {
  const storedState = req.cookies?.[OAUTH_STATE_COOKIE_NAME];
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, getAuthCookieOptions());

  if (req.query.error) {
    return redirectLoginWithError(res, 'Google sign-in was cancelled or denied.');
  }

  const { code, state } = req.query;
  if (
    typeof code !== 'string' ||
    typeof state !== 'string' ||
    !timingSafeEqualStrings(state, storedState)
  ) {
    return redirectLoginWithError(
      res,
      'Invalid or expired Google OAuth state. Please try again.'
    );
  }

  try {
    const googleProfile = await exchangeAndVerifyGoogleCode(code);
    const user = await upsertGoogleUser(googleProfile);

    attachAuthCookie(res, user);

    const destination = user.role === 'admin' ? '/admin' : '/student';
    return res.redirect(`${getClientBaseUrl()}${destination}`);
  } catch (error) {
    return redirectLoginWithError(
      res,
      error.message || 'Google authentication failed.'
    );
  }
};

export const verifyGoogleCredential = async (req, res, next) => {
  try {
    const { credential } = req.body;
    const googleProfile = await verifyGoogleIdToken(credential);
    const user = await upsertGoogleUser(googleProfile);

    attachAuthCookie(res, user);

    return res.status(200).json({
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    return next(error);
  }
};
