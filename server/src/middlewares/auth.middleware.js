import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AUTH_COOKIE_NAME, getAuthCookieOptions } from '../utils/authCookie.js';

/**
 * Verifies the HS256 JWT stored strictly inside the httpOnly `token` cookie.
 * Rejects missing, tampered, or expired tokens and attaches the DB user (without passwordHash).
 */
export const verifyToken = async (req, res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token || typeof token !== 'string') {
    return res.status(401).json({
      message: 'Authentication required.',
      code: 'NO_TOKEN',
    });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return next(new Error('JWT_SECRET environment variable is not configured.'));
  }

  try {
    const decoded = jwt.verify(token, jwtSecret, {
      algorithms: ['HS256'],
    });

    if (!decoded?.sub || typeof decoded.sub !== 'string') {
      res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
      return res.status(401).json({
        message: 'Invalid authentication token.',
        code: 'INVALID_TOKEN',
      });
    }

    const user = await User.findById(decoded.sub).select('-passwordHash');
    if (!user) {
      res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
      return res.status(401).json({
        message: 'Account not found or session no longer valid.',
        code: 'INVALID_TOKEN',
      });
    }

    req.user = user;
    req.tokenPayload = decoded;
    return next();
  } catch (error) {
    res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());

    if (error?.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Session expired. Please sign in again.',
        code: 'TOKEN_EXPIRED',
      });
    }

    return res.status(401).json({
      message: 'Invalid authentication token.',
      code: 'INVALID_TOKEN',
    });
  }
};
