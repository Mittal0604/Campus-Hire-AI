import { Router } from 'express';
import {
  getMe,
  handleGoogleCallback,
  initiateGoogleAuth,
  login,
  logout,
  register,
  verifyGoogleCredential,
} from '../controllers/auth.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  googleTokenSchema,
  loginSchema,
  registerSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validate(registerSchema, 'body'), register);
router.post('/login', validate(loginSchema, 'body'), login);
router.post('/logout', logout);
router.get('/me', verifyToken, getMe);

router.get('/google', initiateGoogleAuth);
router.get('/google/callback', handleGoogleCallback);
router.post('/google', validate(googleTokenSchema, 'body'), verifyGoogleCredential);

export default router;
