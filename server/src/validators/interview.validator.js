import mongoose from 'mongoose';
import { z } from 'zod';

export const startInterviewSchema = z.object({
  jobRoleId: z
    .string({ error: 'jobRoleId is required.' })
    .trim()
    .min(1, 'jobRoleId is required.')
    .refine((value) => mongoose.isValidObjectId(value), {
      message: 'Invalid jobRoleId format.',
    }),
});

export const submitAnswerSchema = z.object({
  answer: z
    .string({ error: 'Answer is required.' })
    .trim()
    .min(5, 'Answer must be at least 5 characters.')
    .max(3000, 'Answer must be at most 3000 characters.'),
});

export const llmEvaluationSchema = z.object({
  score: z.coerce
    .number({ error: 'score must be a number.' })
    .min(0, 'score cannot be below 0.')
    .max(10, 'score cannot exceed 10.')
    .transform((val) => Math.round(val)),
  feedback: z
    .string({ error: 'feedback is required.' })
    .trim()
    .min(1, 'feedback cannot be empty.'),
});

export const llmQuestionSchema = z.object({
  question: z
    .string({ error: 'question is required.' })
    .trim()
    .min(10, 'Generated question is too short.'),
});
