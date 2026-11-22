import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from './helpers';

const WEAK = "Nowadays people use phones a lot.\nI think it's bad because kids don't sleep.\nIn conclusion, phones are bad.";

test.describe('essay editor', () => {
  test('Writing hub explains how to write and opens the editor from a task row', async ({ page }) => {
    await page.goto('/writing');
    await expect(page.getByRole('heading', { name: /Эссе қалай жазылады/ })).toBeVisible();
    await page.getByRole('link', { name: 'Task 2 эссе жазу' }).click();
    await expect(page).toHaveURL(/#writing-task2$/);
    await page.getByRole('link', { name: /Жазу\s*: Many people now spend several hours/ }).click();
    await expect(page).toHaveURL(/\/writing\/tasks\/t2-smartphones\/write$/);
    await expect(page.getByLabel('Сіздің жауабыңыз')).toBeVisible();
  });

  test('task page → write → autosave → reopen the draft → check → results', async ({ page }) => {
    await page.goto('/writing/tasks/t2-smartphones');
    await page.getByRole('link', { name: 'Жауап жазу' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Task 2 · Екі сұрақты эссе');

    const box = page.getByLabel('Сіздің жауабыңыз');
    await expect(box).toHaveAttribute('spellcheck', 'false');
    await expect(box).toHaveAttribute('lang', 'en');
    await box.fill(WEAK);
    await expect(page.getByText(/^Сақталды:/)).toBeVisible();
    await expect(page.getByText('19 / 250 сөз')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Таймерді тоқтату' })).toBeVisible();

    // the draft is restored after a reload
    await page.reload();
    await expect(page.getByText('Бұл тапсырма бойынша соңғы эссеңіз ашылды.')).toBeVisible();
    await expect(page.getByLabel('Сіздің жауабыңыз')).toHaveValue(WEAK);

    await page.getByRole('button', { name: 'Тексеру', exact: true }).click();
    const results = page.getByRole('heading', { name: 'Тексеру нәтижесі' });
    await expect(results).toBeFocused();
    const contractions = page.getByRole('listitem').filter({ hasText: 'Назар аударыңыз: Қысқартулар' });
    await expect(contractions).toContainText("it's");
    await contractions.getByRole('link', { name: /Academic style/ }).click();
    await expect(page).toHaveURL(/\/writing\/guides\/academic-style$/);
    await page.goBack();
    await expect(page.getByLabel('Сіздің жауабыңыз')).toHaveValue(WEAK);
    await expect(page.getByRole('heading', { name: 'Тексеру нәтижесі' })).toBeVisible();

    // editing after a check marks the result as outdated
    await page.getByLabel('Сіздің жауабыңыз').fill(`${WEAK}\nMore text.`);
    await expect(page.getByText('Тексеруден кейін мәтін өзгерді')).toBeVisible();
  });

  test('start a new essay instead of the saved draft', async ({ page }) => {
    await page.goto('/writing/tasks/t1-line-transport/write');
    await page.getByLabel('Сіздің жауабыңыз').fill('Overall, cars were the most popular.');
    await expect(page.getByText(/^Сақталды:/)).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Жаңа эссе бастау' }).click();
    await expect(page.getByLabel('Сіздің жауабыңыз')).toHaveValue('');
    await expect(page.locator('main').getByRole('figure')).toContainText('Average daily journeys');
  });

  test('timer counts real time and stops while paused', async ({ page }) => {
    await page.clock.install();
    await page.goto('/writing/tasks/t2-sugar-tax/write');
    await expect(page.getByRole('timer')).toHaveText('40:00');
    await page.getByLabel('Сіздің жауабыңыз').fill('Taxes on sugary drinks');
    await page.clock.fastForward('05:00');
    await expect(page.getByRole('timer')).toHaveText('35:00');
    await page.getByRole('button', { name: 'Таймерді тоқтату' }).click();
    await page.clock.fastForward('10:00');
    await expect(page.getByRole('timer')).toHaveText('35:00');
    await page.getByRole('button', { name: 'Таймерді жалғастыру' }).click();
    await page.clock.fastForward('01:00');
    await expect(page.getByRole('timer')).toHaveText('34:00');
  });

  test('+25 % time applies to the timer', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rw.a11y', JSON.stringify({ extraTime: true })));
    await page.goto('/writing/tasks/t2-food-waste/write');
    await expect(page.getByRole('timer')).toHaveText('50:00');
    await page.goto('/writing/tasks/t1-pie-energy/write');
    await expect(page.getByRole('timer')).toHaveText('25:00');
  });

  test('my essays: list, open, delete with confirmation', async ({ page }) => {
    await page.goto('/writing/tasks/t2-food-waste/write');
    await page.getByLabel('Сіздің жауабыңыз').fill('Food is wasted because people buy too much.');
    await page.getByRole('button', { name: 'Тексеру', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Тексеру нәтижесі' })).toBeFocused();

    await page.getByRole('link', { name: 'Менің эсселерім' }).click();
    const row = page.getByRole('listitem').filter({ hasText: 'Мәселе және шешім' });
    await expect(row).toContainText('Тексерілді');
    await row.getByRole('link').click();
    await expect(page.getByLabel('Сіздің жауабыңыз')).toHaveValue('Food is wasted because people buy too much.');
    await expect(page.getByRole('heading', { name: 'Тексеру нәтижесі' })).toBeVisible();

    await page.goBack();
    await page.getByRole('button', { name: 'Эссені жою: Task 2 · Мәселе және шешім' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Эссені жою керек пе?' });
    await dialog.getByRole('button', { name: 'Жою' }).click();
    await expect(page.getByText('Эсселер әзірге жоқ')).toBeVisible();
    await expect(page.locator('#main')).toBeFocused();
  });

  test('no horizontal scroll at 360 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const path of ['/writing/tasks/t1-map-village/write', '/writing/tasks/t2-remote-work/write', '/writing/essays']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});

test.describe('axe on essay screens: 0 serious/critical', () => {
  test('retro theme', async ({ page }) => {
    test.slow();
    await page.goto('/writing/essays');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoA11yViolations(page, `/writing/essays empty (retro)`);

    await page.goto('/writing/tasks/t1-mixed-water/write');
    await page.getByLabel('Сіздің жауабыңыз').fill(WEAK);
    await page.getByRole('button', { name: 'Тексеру', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Тексеру нәтижесі' })).toBeFocused();
    await expectNoA11yViolations(page, `editor with results (retro)`);

    await page.goto('/writing/essays');
    await expect(page.getByRole('link', { name: /Екі диаграмма/ })).toBeVisible();
    await expectNoA11yViolations(page, `/writing/essays (retro)`);
  });
});
