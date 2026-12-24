import mongoose from 'mongoose';
import { z } from 'zod';

export const createScanSchema = z.object({
  jobRoleId: z
    .string({ error: 'jobRoleId is required.' })
    .trim()
    .min(1, 'jobRoleId is required.')
    .refine((value) => mongoose.isValidObjectId(value), {
      message: 'Invalid jobRoleId format.',
    }),
  scanType: z.enum(['standard', 'premium']).optional().default('standard'),
});

const atsKeywordItemSchema = z.object({
  keyword: z.string().trim().min(1),
  found: z.boolean(),
  suggestion: z.string().trim().default(''),
});

const rewrittenBulletItemSchema = z.object({
  original: z.string().trim().default(''),
  improved: z.string().trim().min(1),
});

export const llmScanOutputSchema = z.object({
  heuristicScore: z.coerce
    .number({ error: 'heuristicScore must be a number.' })
    .min(0, 'heuristicScore cannot be below 0.')
    .max(100, 'heuristicScore cannot exceed 100.')
    .transform((val) => Math.round(val)),
  matchedSkills: z.array(
    z.string().trim().min(1, 'Skill string cannot be empty.')
  ),
  missingSkills: z.array(
    z.string().trim().min(1, 'Skill string cannot be empty.')
  ),
  feedback: z
    .string({ error: 'feedback is required.' })
    .trim()
    .min(1, 'feedback cannot be empty.'),
});

export const llmPremiumScanOutputSchema = llmScanOutputSchema.extend({
  atsKeywordBreakdown: z.array(atsKeywordItemSchema).default([]),
  rewrittenBullets: z.array(rewrittenBulletItemSchema).default([]),
});
