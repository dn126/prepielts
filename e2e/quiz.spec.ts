import { expect, test } from '@playwright/test';
import { expectNoA11yViolations, setTheme } from './helpers';

test.describe('quiz', () => {
  test('lesson self-check: answer, confirm unanswered, result, review, history', async ({ page }) => {
    await page.goto('/writing/guides/academic-style');
    await page.getByRole('link', { name: 'Бастау' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Өзіңді тексер');

    // question 3 is a gap: type the answer; answer question 1 with the option whose text is right
    await page.getByRole('radio', { name: /Children today tend to read fewer books/ }).check({ force: true });
    await expect(page.getByRole('progressbar', { name: 'Жауап берілді' })).toHaveAttribute('aria-valuenow', '1');
    await page.getByRole('button', { name: '3-сұрақ, жауап жоқ' }).click();
    await expect(page.getByRole('heading', { name: '3-сұрақ / 5' })).toBeFocused();
    await page.getByLabel('Сіздің жауабыңыз').fill('It is');

    await page.getByRole('button', { name: 'Тестті қазір аяқтау' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Тестті аяқтау керек пе?' });
    await expect(dialog).toContainText('Жауапсыз сұрақтар: 3');
    await dialog.getByRole('button', { name: 'Аяқтау' }).click();

    await expect(page.getByRole('heading', { name: 'Нәтиже' })).toBeFocused();
    await expect(page.getByText('2 / 5')).toBeVisible();
    await page.getByRole('button', { name: 'Тек қателер' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: '1-сұрақ / 5' })).toHaveCount(0);
    await expect(page.getByText('Жауап берілмеген').first()).toBeVisible();

    await page.goto('/history');
    await expect(page.getByText('Academic style: formal and objective')).toBeVisible();
    await expect(page.getByText('2 / 5')).toBeVisible();
  });

  test('MCQ options are shuffled between runs but the right answer stays right', async ({ page }) => {
    // 8 runs × 3 options: the chance that every run shows the same order by luck is (1/6)^7
    const orders = new Set<string>();
    for (let run = 0; run < 8; run++) {
      await page.goto('/quiz/lesson/academic-style');
      await expect(page.getByRole('heading', { name: '1-сұрақ / 5' })).toBeVisible();
      const labels = await page.locator('label').filter({ has: page.locator('input[type=radio]') }).allInnerTexts();
      expect(labels.map((l) => l.slice(0, 2))).toEqual(['A.', 'B.', 'C.']);
      orders.add(labels.map((l) => l.slice(2)).join('|'));
    }
    expect(orders.size).toBeGreaterThan(1);

    await page.getByRole('radio', { name: /Children today tend to read fewer books/ }).check({ force: true });
    await page.getByRole('button', { name: 'Тестті қазір аяқтау' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Аяқтау' }).click();
    const q1 = page.getByRole('listitem').filter({ hasText: '1-сұрақ / 5' });
    await expect(q1.getByText('Дұрыс', { exact: true })).toBeVisible();
    await expect(q1).not.toContainText('Option');
  });

  test('topic test and random quiz start from their entry points', async ({ page }) => {
    await page.goto('/grammar/perfect-tenses');
    await page.getByRole('link', { name: 'Тақырып бойынша тест' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Тақырып бойынша тест');
    await expect(page.getByRole('heading', { name: /1-сұрақ \/ \d+/ })).toBeVisible();

    await page.goto('/');
    await page.getByRole('link', { name: /Кездейсоқ сұрақтар/ }).click();
    await expect(page.getByRole('heading', { name: '1-сұрақ / 10' })).toBeVisible();
  });

  test('over the word limit is marked wrong with the reason', async ({ page }) => {
    await page.goto('/quiz/lesson/reading-completion');
    await page.getByRole('textbox', { name: 'Сіздің жауабыңыз' }).fill('both light and remarkably strong');
    await page.getByRole('button', { name: 'Тестті қазір аяқтау' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Аяқтау' }).click();
    await expect(page.getByText('Сөз шегінен асып кетті (ең көбі 2)')).toBeVisible();
  });
});

test.describe('axe on quiz screens: 0 serious/critical', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const hc of [false, true]) {
      test(`${theme}${hc ? ' high-contrast' : ''}`, async ({ page }) => {
        test.slow();
        await setTheme(page, theme, hc);
        await page.goto('/quiz/lesson/reading-tfng');
        await page.getByRole('radio', { name: 'TRUE' }).check({ force: true });
        await expectNoA11yViolations(page, `quiz answering (${theme}${hc ? ', hc' : ''})`);
        await page.getByRole('button', { name: 'Тестті қазір аяқтау' }).click();
        await expectNoA11yViolations(page, `quiz confirm dialog (${theme}${hc ? ', hc' : ''})`);
        await page.getByRole('alertdialog').getByRole('button', { name: 'Аяқтау' }).click();
        await expect(page.getByRole('heading', { name: 'Нәтиже' })).toBeFocused();
        await expectNoA11yViolations(page, `quiz review (${theme}${hc ? ', hc' : ''})`);
        await page.goto('/history');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectNoA11yViolations(page, `history (${theme}${hc ? ', hc' : ''})`);
      });
    }
  }
});
