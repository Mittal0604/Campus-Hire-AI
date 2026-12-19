import { z } from 'zod';
import { jobQuerySchema } from './job.validator.js';

export const adminStudentsQuerySchema = z.object({
  page: z.coerce
    .number({ error: 'Page must be a positive integer.' })
    .int('Page must be an integer.')
    .min(1, 'Page must be at least 1.')
    .default(1),
  limit: z.coerce
    .number({ error: 'Limit must be a positive integer.' })
    .int('Limit must be an integer.')
    .min(1, 'Limit must be at least 1.')
    .max(50, 'Limit cannot exceed 50.')
    .default(10),
  search: z.string().trim().max(100, 'Search query is too long.').default(''),
  sortBy: z
    .enum(['newest', 'oldest', 'name_asc'], {
      error: 'Invalid sortBy option.',
    })
    .default('newest'),
});

export const adminJobsQuerySchema = jobQuerySchema.extend({
  status: z
    .enum(['all', 'active', 'inactive'], {
      error: 'Invalid status filter.',
    })
    .default('all'),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['student', 'admin'], {
    error: 'Role must be student or admin.',
  }),
});
