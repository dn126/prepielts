import { expect, test } from '@playwright/test';
import { expectNoA11yViolations, setTheme } from './helpers';

test.describe('reading practice', () => {
  test('answer, finish, review and jump to the evidence in the text', async ({ page }) => {
    await page.goto('/reading');
    await page.getByRole('link', { name: /Gardens in the Sky/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gardens in the Sky');
    await expect(page.getByRole('timer')).toHaveText('20:00');

    await page.getByRole('tab', { name: /Сұрақтар/ }).click();
    await expect(page.getByRole('heading', { name: '1–5 сұрақтар' })).toBeVisible();
    // Q1: paragraph B → heading vi
    await page.getByRole('combobox').first().selectOption('vi');
    // Q6 (TFNG): "Turf roofs have traditionally been used…" → TRUE
    const q6 = page.getByRole('group', { name: 'Жауапты таңдаңыз' }).first();
    await q6.getByRole('radio', { name: 'TRUE' }).check({ force: true });
    await expect(page.getByText('Жауап берілді: 2 / 16')).toBeVisible();

    await page.getByRole('button', { name: 'Тестті аяқтау' }).first().click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Аяқтау' }).click();
    await expect(page.getByRole('heading', { name: 'Нәтиже' })).toBeFocused();
    await expect(page.getByText('2 / 16')).toBeVisible();

    await page.getByRole('tab', { name: /Сұрақтар/ }).click();
    await page.getByRole('button', { name: 'Мәтінде көрсету (C абзацы)' }).first().click();
    const mark = page.locator('mark#evidence-mark');
    await expect(mark).toBeFocused();
    await expect(mark).toContainText('A green roof behaves more like a sponge.');
    await expect(page.getByRole('tab', { name: 'Мәтін' })).toHaveAttribute('aria-selected', 'true');

    await page.goto('/history');
    await expect(page.getByText('Gardens in the Sky')).toBeVisible();
  });

  test('wide screen shows text and questions side by side', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/reading/passages/story-of-salt');
    await expect(page.getByRole('tab')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'The Story of Salt', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: '1–5 сұрақтар' })).toBeVisible();
  });
});

test.describe('mock test', () => {
  test('rules, +25 % time, 40 numbered questions across 3 parts, approximate band', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rw.a11y', JSON.stringify({ extraTime: true })));
    await page.goto('/reading/mock');
    await expect(page.getByText('+25 % уақыт қосылған')).toBeVisible();
    await page.getByRole('button', { name: 'Тестті бастау' }).click();
    await expect(page.getByRole('timer')).toHaveText('1:15:00');
    await expect(page.getByText('Жауап берілді: 0 / 40')).toBeVisible();

    await page.getByText('3-бөлім').click();
    await page.getByRole('tab', { name: /Сұрақтар/ }).click();
    await expect(page.getByRole('heading', { name: '27–31 сұрақтар' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '40-сұрақ' })).toBeVisible();

    await page.getByRole('button', { name: 'Тестті аяқтау' }).first().click();
    await expect(page.getByRole('alertdialog')).toContainText('Жауапсыз сұрақтар: 40');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Аяқтау' }).click();
    await expect(page.getByText('шамамен band 0.0')).toBeVisible();
  });

  test('submits automatically when the time is up', async ({ page }) => {
    await page.clock.install();
    await page.goto('/reading/mock');
    await page.getByRole('button', { name: 'Тестті бастау' }).click();
    await page.getByRole('tab', { name: /Сұрақтар/ }).click();
    await page.getByRole('group', { name: 'Жауапты таңдаңыз' }).first().getByRole('radio', { name: 'TRUE' }).check({ force: true });
    await page.clock.fastForward('01:00:02');
    await expect(page.getByRole('heading', { name: 'Нәтиже' })).toBeVisible();
    await expect(page.getByText('1 / 40')).toBeVisible();
  });

  test('no horizontal scroll at 360 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const path of ['/reading/passages/bird-navigation', '/reading/mock']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});

test.describe('axe on reading screens: 0 serious/critical', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const hc of [false, true]) {
      test(`${theme}${hc ? ' high-contrast' : ''}`, async ({ page }) => {
        test.slow();
        await setTheme(page, theme, hc);
        const label = (s: string) => `${s} (${theme}${hc ? ', hc' : ''})`;
        await page.goto('/reading/passages/green-roofs');
        await expect(page.getByRole('timer')).toBeVisible();
        await expectNoA11yViolations(page, label('passage text'));
        await page.getByRole('tab', { name: /Сұрақтар/ }).click();
        await expectNoA11yViolations(page, label('passage questions'));
        await page.getByRole('button', { name: 'Тестті аяқтау' }).first().click();
        await page.getByRole('alertdialog').getByRole('button', { name: 'Аяқтау' }).click();
        await page.getByRole('tab', { name: /Сұрақтар/ }).click();
        await expectNoA11yViolations(page, label('passage review'));
        await page.getByRole('button', { name: /Мәтінде көрсету/ }).first().click();
        await expect(page.locator('mark#evidence-mark')).toBeFocused();
        await expectNoA11yViolations(page, label('evidence highlighted'));

        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/reading/mock');
        await expectNoA11yViolations(page, label('mock rules'));
        await page.getByRole('button', { name: 'Тестті бастау' }).click();
        await expect(page.getByRole('timer')).toBeVisible();
        await expectNoA11yViolations(page, label('mock running, wide layout'));
      });
    }
  }
});
