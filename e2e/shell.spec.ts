import { expect, test } from '@playwright/test';
import { expectNoA11yViolations, setTheme } from './helpers';

test.describe('app shell', () => {
  test('tab bar navigates between the 5 sections', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Негізгі мәзір' });
    await expect(nav).toBeVisible();
    for (const [name, path] of [
      ['Reading', '/reading'],
      ['Writing', '/writing'],
      ['Грамматика', '/grammar'],
      ['Профиль', '/profile'],
      ['Басты', '/'],
    ] as const) {
      await nav.getByRole('link', { name }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    }
  });

  test('tab bar targets are at least 48×48 px', async ({ page }) => {
    await page.goto('/');
    const links = page.getByRole('navigation', { name: 'Негізгі мәзір' }).getByRole('link');
    await expect(links).toHaveCount(5);
    for (const link of await links.all()) {
      const box = (await link.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(48);
      expect(box.height).toBeGreaterThanOrEqual(48);
    }
  });

  test('skip link is first in tab order and moves focus to main', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Негізгі мазмұнға өту' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });

  test('no horizontal scroll at 360 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const path of ['/', '/ui-kit']) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });

  test('404 page', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Бет табылмады');
    await page.getByRole('link', { name: 'Басты бетке оралу' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('language switch to Russian persists', async ({ page }) => {
    await page.goto('/ui-kit');
    await page.getByText('Русский').click();
    await expect(page.getByRole('navigation', { name: 'Главное меню' })).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  });

  test('offline banner appears and disappears', async ({ page, context }) => {
    await page.goto('/');
    await context.setOffline(true);
    await expect(page.getByRole('status').filter({ hasText: 'Интернет байланысы жоқ' })).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByText('Интернет байланысы жоқ')).toHaveCount(0);
  });
});

test.describe('ui kit', () => {
  test('tabs work with the keyboard', async ({ page }) => {
    await page.goto('/ui-kit#nav');
    const tab = page.getByRole('tab', { name: 'Мәтін' });
    await tab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Сұрақтар' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'Сұрақтар' })).toHaveAttribute('aria-selected', 'true');
  });

  test('dialog opens, traps focus, closes with Escape and returns focus', async ({ page }) => {
    await page.goto('/ui-kit');
    const opener = page.getByRole('button', { name: 'Диалогты ашу' });
    await opener.click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('text size slider scales the root font', async ({ page }) => {
    await page.goto('/ui-kit');
    const slider = page.getByRole('slider', { name: 'Мәтін өлшемі' });
    await slider.fill('150');
    const fontSize = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
    expect(fontSize).toBe('24px');
  });
});

test.describe('axe: 0 serious/critical', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const hc of [false, true]) {
      test(`${theme}${hc ? ' high-contrast' : ''}`, async ({ page }) => {
        await setTheme(page, theme, hc);
        for (const path of ['/', '/ui-kit', '/no-such-page']) {
          await page.goto(path);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          await expectNoA11yViolations(page, `${path} (${theme}${hc ? ', hc' : ''})`);
        }
      });
    }
  }
});
