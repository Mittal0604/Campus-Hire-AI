import { z } from 'zod';

const emailField = z
  .string({ error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Please provide a valid email address.'));

export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required.' })
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(100, 'Name must be at most 100 characters.'),
  email: emailField,
  password: z
    .string({ error: 'Password is required.' })
    .min(6, 'Password must be at least 6 characters.')
    .max(128, 'Password must be at most 128 characters.'),
  role: z.enum(['student', 'admin']).default('student'),
  adminInviteCode: z.string().trim().max(128).optional(),
});

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string({ error: 'Password is required.' })
    .min(1, 'Password is required.')
    .max(128, 'Password must be at most 128 characters.'),
  portal: z.enum(['student', 'admin']).optional(),
});

export const googleTokenSchema = z.object({
  credential: z
    .string({ error: 'Google credential token is required.' })
    .trim()
    .min(10, 'Invalid Google credential token.'),
});
