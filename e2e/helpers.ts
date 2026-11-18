import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** Fails on serious/critical WCAG 2.1 A/AA violations and prints them readably. */
export async function expectNoA11yViolations(page: Page, label = page.url()) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  const report = bad
    .map((v) => `${v.impact} ${v.id}: ${v.help}\n${v.nodes.map((n) => '   ' + n.target.join(' ')).join('\n')}`)
    .join('\n');
  expect(bad, `axe violations on ${label}:\n${report}`).toEqual([]);
}

export async function setTheme(page: Page, theme: 'light' | 'dark', highContrast = false) {
  await page.addInitScript(
    ([t, hc]) => localStorage.setItem('rw.a11y', JSON.stringify({ theme: t, highContrast: hc })),
    [theme, highContrast] as const,
  );
}
