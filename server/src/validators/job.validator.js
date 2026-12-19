import { z } from 'zod';

export const createJobSchema = z.object({
  title: z
    .string({ error: 'Job title is required.' })
    .trim()
    .min(2, 'Job title must be at least 2 characters.')
    .max(120, 'Job title must be at most 120 characters.'),
  company: z
    .string({ error: 'Company name is required.' })
    .trim()
    .min(2, 'Company name must be at least 2 characters.')
    .max(120, 'Company name must be at most 120 characters.'),
  location: z
    .string()
    .trim()
    .max(120, 'Location must be at most 120 characters.')
    .optional(),
  ctc: z
    .string()
    .trim()
    .max(80, 'CTC must be at most 80 characters.')
    .optional(),
  experienceLevel: z
    .string()
    .trim()
    .max(80, 'Experience level must be at most 80 characters.')
    .optional(),
  description: z
    .string({ error: 'Job description is required.' })
    .trim()
    .min(10, 'Job description must be at least 10 characters.')
    .max(5000, 'Job description must be at most 5000 characters.'),
  requiredSkills: z
    .array(
      z
        .string({ error: 'Each required skill must be a string.' })
        .trim()
        .min(1, 'Required skill cannot be empty.')
        .max(60, 'Skill name must be at most 60 characters.'),
      { error: 'requiredSkills must be an array of skills.' }
    )
    .min(1, 'At least one required skill is required.')
    .max(30, 'Cannot specify more than 30 required skills.'),
  isActive: z.boolean().optional(),
});

export const updateJobSchema = createJobSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update.',
  });

export const jobQuerySchema = z.object({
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
    .enum(['newest', 'oldest', 'company_asc', 'title_asc'], {
      error: 'Invalid sortBy option.',
    })
    .default('newest'),
});
