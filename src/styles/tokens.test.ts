import { readFileSync } from 'node:fs';
import path from 'node:path';
import { contrastRatio } from '@/lib/contrast';

const css = readFileSync(path.resolve(import.meta.dirname, 'tokens.css'), 'utf8');

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No block ${selector}`);
  const body = css.slice(start, css.indexOf('}', start));
  const vars: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) vars[m[1]] = m[2];
  return vars;
}

const t = block(':root');

const TEXT_PAIRS: [string, string][] = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['text', 'surface-2'],
  ['text-2', 'bg'],
  ['text-2', 'surface'],
  ['text-2', 'surface-2'],
  ['link', 'bg'],
  ['link', 'surface'],
  ['link', 'surface-2'],
  ['link', 'primary-soft'],
  ['link', 'menu'],
  ['link', 'news'],
  ['text', 'primary-soft'],
  ['text', 'menu'],
  ['text', 'news'],
  ['text', 'btn-face'],
  ['error-strong', 'btn-face'],
  ['on-primary', 'primary'],
  ['on-primary', 'primary-hover'],
  ['on-badge', 'badge'],
  ['accent-text', 'surface'],
  ['accent-text', 'bg'],
  ['success', 'surface'],
  ['success', 'success-soft'],
  ['error', 'surface'],
  ['error', 'error-soft'],
  ['warning', 'surface'],
  ['warning', 'warning-soft'],
  ['text', 'success-soft'],
  ['text', 'error-soft'],
  ['text', 'warning-soft'],
];
const UI_PAIRS: [string, string][] = [
  ['border-strong', 'surface'],
  ['border-strong', 'bg'],
  ['frame', 'menu'],
  ['frame', 'news'],
  ['focus', 'bg'],
  ['focus', 'surface'],
  ['focus', 'menu'],
  ['focus', 'news'],
  ['primary', 'surface'],
  ['btn-dark', 'btn-face'],
  ...[1, 2, 3, 4, 5, 6].flatMap((n): [string, string][] => [
    [`chart-${n}`, 'surface'],
    [`chart-${n}`, 'bg'],
  ]),
];

describe('retro theme contrast', () => {
  it.each(TEXT_PAIRS)('%s on %s ≥ 4.5:1', (fg, bg) => {
    expect(t[fg], fg).toBeDefined();
    expect(t[bg], bg).toBeDefined();
    expect(contrastRatio(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(UI_PAIRS)('%s on %s ≥ 3:1', (fg, bg) => {
    expect(t[fg], fg).toBeDefined();
    expect(contrastRatio(t[fg], t[bg])).toBeGreaterThanOrEqual(3);
  });
});

it('keeps the early-2000s palette', () => {
  expect(t.menu.toLowerCase()).toBe('#ffcc00');
  expect(t.news.toLowerCase()).toBe('#e0e080');
  expect(t.surface.toLowerCase()).toBe('#ffffff');
  expect(t.frame.toLowerCase()).toBe('#000000');
});

it('has a single theme', () => {
  expect(css).not.toMatch(/data-theme|data-contrast|prefers-color-scheme/);
});
