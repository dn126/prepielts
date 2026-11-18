import { z } from 'zod';

/** Accessibility settings. Stored in localStorage (guest) and in profiles.a11y (signed-in). */
export const a11ySchema = z.object({
  textScale: z.number().int().min(100).max(200).default(100),
  lineHeight: z.union([z.literal(1.55), z.literal(1.8), z.literal(2.1)]).default(1.55),
  dyslexiaFont: z.boolean().default(false),
  highContrast: z.boolean().default(false),
  theme: z.enum(['system', 'light', 'dark']).default('system'),
  reduceMotion: z.boolean().default(false),
  extraTime: z.boolean().default(false),
  ttsRate: z.number().min(0.75).max(1.25).default(1),
});
export type A11ySettings = z.infer<typeof a11ySchema>;

export const DEFAULT_A11Y: A11ySettings = a11ySchema.parse({});
export const A11Y_STORAGE_KEY = 'rw.a11y';
export const LINE_HEIGHTS = [1.55, 1.8, 2.1] as const;

/** Parses anything (corrupted storage, old versions) into valid settings. */
export function parseA11y(raw: unknown): A11ySettings {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const result = a11ySchema.safeParse(obj);
  if (result.success) return result.data;
  // keep the valid fields, drop broken ones
  const out: Record<string, unknown> = { ...DEFAULT_A11Y };
  for (const [k, v] of Object.entries(obj)) {
    const field = a11ySchema.shape[k as keyof A11ySettings];
    if (field && field.safeParse(v).success) out[k] = v;
  }
  return out as A11ySettings;
}

export function loadA11y(): A11ySettings {
  try {
    return parseA11y(JSON.parse(localStorage.getItem(A11Y_STORAGE_KEY) ?? '{}'));
  } catch {
    return DEFAULT_A11Y;
  }
}

export function saveA11y(s: A11ySettings) {
  try {
    localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable (private mode) — settings still apply for this session */
  }
}

export function resolveTheme(theme: A11ySettings['theme']): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Mirrors the inline script in index.html. */
export function applyA11y(s: A11ySettings, root: HTMLElement = document.documentElement) {
  root.dataset.theme = resolveTheme(s.theme);
  toggleAttr(root, 'contrast', s.highContrast ? 'high' : null);
  toggleAttr(root, 'font', s.dyslexiaFont ? 'atkinson' : null);
  toggleAttr(root, 'motion', s.reduceMotion ? 'reduce' : null);
  root.style.setProperty('--font-scale', String(s.textScale / 100));
  root.style.setProperty('--leading', String(s.lineHeight));
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', root.dataset.theme === 'dark' ? '#0B1220' : '#1D4ED8');
}

function toggleAttr(el: HTMLElement, key: string, value: string | null) {
  if (value) el.dataset[key] = value;
  else delete el.dataset[key];
}

/** Applies "+25 % time" (IELTS special arrangements) to any timer duration. */
export function withExtraTime(seconds: number, s: Pick<A11ySettings, 'extraTime'>): number {
  return s.extraTime ? Math.round(seconds * 1.25) : seconds;
}

export function prefersReducedMotion(s: Pick<A11ySettings, 'reduceMotion'>): boolean {
  return s.reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
