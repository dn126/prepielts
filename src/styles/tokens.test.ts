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

const light = block(':root');
const themes: Record<string, Record<string, string>> = {
  light,
  dark: { ...light, ...block(":root[data-theme='dark']") },
  'high-contrast': { ...light, ...block(":root[data-contrast='high']") },
};
themes['high-contrast-dark'] = {
  ...themes.dark,
  ...block(":root[data-contrast='high']"),
  ...block(":root[data-theme='dark'][data-contrast='high']"),
};

// [foreground, background]
const TEXT_PAIRS: [string, string][] = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['text', 'surface-2'],
  ['text-2', 'bg'],
  ['text-2', 'surface'],
  ['text-2', 'surface-2'],
  ['link', 'bg'],
  ['link', 'surface'],
  ['link', 'primary-soft'],
  ['text', 'primary-soft'],
  ['on-primary', 'primary'],
  ['on-primary', 'primary-hover'],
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
  ['focus', 'bg'],
  ['focus', 'surface'],
  ['primary', 'surface'],
  ...[1, 2, 3, 4, 5, 6].flatMap((n): [string, string][] => [
    [`chart-${n}`, 'surface'],
    [`chart-${n}`, 'bg'],
  ]),
];

describe.each(Object.entries(themes))('theme %s', (_name, t) => {
  it.each(TEXT_PAIRS)('%s on %s ≥ 4.5:1', (fg, bg) => {
    expect(t[fg], fg).toBeDefined();
    expect(t[bg], bg).toBeDefined();
    expect(contrastRatio(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(UI_PAIRS)('%s on %s ≥ 3:1', (fg, bg) => {
    expect(contrastRatio(t[fg], t[bg])).toBeGreaterThanOrEqual(3);
  });
});

it('brand colours from the spec are kept', () => {
  expect(light.primary.toLowerCase()).toBe('#1d4ed8');
  expect(light.text.toLowerCase()).toBe('#0f172a');
  expect(light['accent-text'].toLowerCase()).toBe('#b45309');
  expect(light.success.toLowerCase()).toBe('#15803d');
  expect(light.error.toLowerCase()).toBe('#b91c1c');
});
