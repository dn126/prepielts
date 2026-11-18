import { expect, test } from '@playwright/test';
import { expectNoA11yViolations, setTheme } from './helpers';

const SCREENS = [
  '/grammar',
  '/grammar/perfect-tenses',
  '/grammar/perfect-tenses/present-perfect',
  '/writing',
  '/writing/guides/task1-line-graph',
  '/writing/guides/task1-map',
  '/writing/guides/task2-opinion',
  '/writing/tasks/t1-pie-energy',
  '/writing/tasks/t1-mixed-water',
  '/reading',
  '/reading/guides/reading-tfng',
];

test.describe('main scenario: home → topic → lesson', () => {
  test('find a grammar lesson, save it to favourites, go to the next lesson', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('IELTS');
    await page.getByRole('link', { name: /Грамматика.*Академиялық/ }).click();
    await expect(page).toHaveURL(/\/grammar$/);
    await page.getByRole('link', { name: /Perfect шақтары/ }).click();
    await page.locator('a[href="/grammar/perfect-tenses/present-perfect"]').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Present Perfect');

    const fav = page.getByRole('button', { name: 'Таңдаулыларға қосу: Present Perfect' });
    await fav.click();
    await expect(fav).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(page.getByRole('button', { name: 'Таңдаулыларға қосу: Present Perfect' })).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('navigation', { name: 'Сабақтар бойынша навигация' }).getByRole('link', { name: /Келесі сабақ/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Present Perfect Continuous');
    await expect(page.locator('#main')).toBeFocused();
  });

  test('writing task: chart with a data table and a link to the guide', async ({ page }) => {
    await page.goto('/writing');
    await page.getByRole('link', { name: /Average daily journeys/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Task 1 · Сызықтық график');
    await page.getByText('Деректерді кесте түрінде көрсету').click();
    await expect(page.getByRole('region', { name: /Average daily journeys/ }).getByRole('row')).toHaveCount(6);
    await page.getByRole('link', { name: /Line graphs: describing trends/ }).click();
    await expect(page).toHaveURL(/\/writing\/guides\/task1-line-graph$/);
  });

  test('unknown lesson shows 404', async ({ page }) => {
    await page.goto('/grammar/perfect-tenses/no-such-lesson');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Бет табылмады');
  });

  test('Russian UI translates topic titles', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rw.lang', 'ru'));
    await page.goto('/grammar');
    await expect(page.getByRole('link', { name: /Времена группы Perfect/ })).toBeVisible();
  });

  test('no horizontal scroll at 360 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const path of SCREENS) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});

test.describe('axe on content screens: 0 serious/critical', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const hc of [false, true]) {
      test(`${theme}${hc ? ' high-contrast' : ''}`, async ({ page }) => {
        test.slow();
        await setTheme(page, theme, hc);
        for (const path of SCREENS) {
          await page.goto(path);
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await expectNoA11yViolations(page, `${path} (${theme}${hc ? ', hc' : ''})`);
        }
      });
    }
  }
});
