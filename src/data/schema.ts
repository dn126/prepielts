import { z } from 'zod';
import { a11ySchema } from '../lib/a11y';

/** User data — mirrors profiles / favorites / attempts / essays tables. */

export const profileSchema = z.object({
  id: z.string(),
  display_name: z.string().max(60).nullable(),
  target_band: z
    .number()
    .min(4)
    .max(9)
    .refine((v) => Number.isInteger(v * 2), 'band goes in steps of 0.5')
    .nullable(),
  exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  ui_lang: z.enum(['kk', 'ru']),
  a11y: a11ySchema.partial(),
  created_at: z.string(),
});
export type Profile = z.infer<typeof profileSchema>;
export type ProfilePatch = Partial<Pick<Profile, 'display_name' | 'target_band' | 'exam_date' | 'ui_lang' | 'a11y'>>;

export const favoriteSchema = z.object({ lesson_id: z.string(), created_at: z.string() });
export type Favorite = z.infer<typeof favoriteSchema>;

export const attemptAnswerSchema = z.object({
  question_id: z.string(),
  given: z.string(),
  correct: z.boolean(),
});
export type AttemptAnswer = z.infer<typeof attemptAnswerSchema>;

export const ATTEMPT_KINDS = ['lesson', 'category', 'random', 'reading', 'mock'] as const;
export const attemptSchema = z
  .object({
    id: z.uuid(),
    kind: z.enum(ATTEMPT_KINDS),
    ref_id: z.string().nullable(),
    score: z.number().int().nonnegative(),
    total: z.number().int().positive(),
    answers: z.array(attemptAnswerSchema),
    duration_sec: z.number().int().nonnegative(),
    created_at: z.string(),
  })
  .refine((a) => a.score <= a.total, 'score cannot exceed total');
export type Attempt = z.infer<typeof attemptSchema>;
export type NewAttempt = Omit<Attempt, 'id' | 'created_at'> & { id?: string; created_at?: string };

/** Result of one rule-based essay check. Text is localised in the UI from id + params. */
export const essayCheckSchema = z.object({
  id: z.string(),
  status: z.enum(['pass', 'warn']),
  params: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
  /** Concrete findings, e.g. repeated words or long sentences */
  details: z.array(z.string()).default([]),
  /** Lesson to review */
  lesson_id: z.string().optional(),
});
export type EssayCheck = z.infer<typeof essayCheckSchema>;

export const essaySchema = z.object({
  id: z.uuid(),
  task_id: z.string(),
  text: z.string().max(20000),
  word_count: z.number().int().nonnegative(),
  duration_sec: z.number().int().nonnegative(),
  checks: z.array(essayCheckSchema).nullable(),
  status: z.enum(['draft', 'checked']),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Essay = z.infer<typeof essaySchema>;
export type EssayInput = Pick<Essay, 'task_id' | 'text' | 'word_count' | 'duration_sec'> &
  Partial<Pick<Essay, 'id' | 'checks' | 'status'>>;

/** Everything a guest keeps locally; moved into the account after sign-up. */
export const userDataSchema = z.object({
  favorites: z.array(favoriteSchema).default([]),
  attempts: z.array(attemptSchema).default([]),
  essays: z.array(essaySchema).default([]),
  profile: profileSchema.partial().default({}),
});
export type UserData = z.infer<typeof userDataSchema>;
