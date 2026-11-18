import { z } from 'zod';

/** Shared form rules (sign-up / sign-in / reset). Messages are i18n keys. */
export const PASSWORD_MIN = 8;

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'errors.required')
  .max(254, 'errors.email')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'errors.email');

export const passwordSchema = z.string().min(1, 'errors.required').min(PASSWORD_MIN, 'errors.passwordMin').max(72, 'errors.passwordMax');

export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1, 'errors.required') });

export const signUpSchema = z
  .object({
    displayName: z.string().trim().max(60, 'errors.nameMax').optional(),
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string().min(1, 'errors.required'),
  })
  .refine((v) => v.password === v.confirm, { message: 'errors.passwordsMatch', path: ['confirm'] });

export const resetSchema = z.object({ email: emailSchema });

export const updatePasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string().min(1, 'errors.required') })
  .refine((v) => v.password === v.confirm, { message: 'errors.passwordsMatch', path: ['confirm'] });

/** Zod error → { field: i18nKey } (first error per field). */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? '_');
    out[k] ??= i.message;
  }
  return out;
}
