import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations, setTheme } from './helpers';

const EMAIL = 'aru@mail.kz';
const PASSWORD = 'secret-pass-1';

async function signUp(page: Page, email = EMAIL) {
  await page.goto('/auth/sign-up');
  await page.getByLabel('Аты').fill('Аружан');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Құпиясөз', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Құпиясөзді қайталаңыз').fill(PASSWORD);
  await page.getByRole('button', { name: 'Тіркелу' }).click();
  await expect(page).toHaveURL(/\/profile$/);
}

test.describe('account', () => {
  test('guest favourite moves into a new account and survives sign-out / sign-in', async ({ page }) => {
    await page.goto('/grammar/perfect-tenses/present-perfect');
    await page.getByRole('button', { name: 'Таңдаулыларға қосу: Present Perfect' }).click();

    await signUp(page);
    await expect(page.getByRole('status').filter({ hasText: 'Деректеріңіз аккаунтқа көшірілді' })).toBeVisible();
    await expect(page.getByText('Аружан')).toBeVisible();

    await page.getByRole('link', { name: /Таңдаулылар/ }).click();
    await expect(page.getByRole('link', { name: /Present Perfect/ })).toBeVisible();

    await page.goto('/profile');
    await page.getByRole('button', { name: 'Шығу' }).click();
    await expect(page.getByText('Сіз қонақ ретінде кірдіңіз')).toBeVisible();
    await page.goto('/favorites');
    await expect(page.getByText('Таңдаулылар әзірге бос')).toBeVisible();

    await page.goto('/auth/sign-in?next=/favorites');
    await page.getByLabel('Email').fill(EMAIL);
    await page.getByLabel('Құпиясөз', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Кіру' }).click();
    await expect(page).toHaveURL(/\/favorites$/);
    await expect(page.getByRole('link', { name: /Present Perfect/ })).toBeVisible();
  });

  test('form validation: errors are linked to fields and focus moves to the first one', async ({ page }) => {
    await page.goto('/auth/sign-in');
    await page.getByRole('button', { name: 'Кіру' }).click();
    const email = page.getByLabel('Email');
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription('Бұл өрісті толтырыңыз');

    await email.fill('nobody@mail.kz');
    await page.getByLabel('Құпиясөз', { exact: true }).fill('wrong-password');
    await page.getByRole('button', { name: 'Кіру' }).click();
    await expect(page.getByRole('alert')).toHaveText('Email немесе құпиясөз қате.');
  });

  test('sign-up: mismatching passwords and taken email', async ({ page }) => {
    await signUp(page, 'taken@mail.kz');
    await page.getByRole('button', { name: 'Шығу' }).click();
    await page.goto('/auth/sign-up');
    await page.getByLabel('Email').fill('taken@mail.kz');
    await page.getByLabel('Құпиясөз', { exact: true }).fill(PASSWORD);
    await page.getByLabel('Құпиясөзді қайталаңыз').fill('different-1');
    await page.getByRole('button', { name: 'Тіркелу' }).click();
    await expect(page.getByLabel('Құпиясөзді қайталаңыз')).toHaveAccessibleDescription('Құпиясөздер сәйкес келмейді');
    await page.getByLabel('Құпиясөзді қайталаңыз').fill(PASSWORD);
    await page.getByRole('button', { name: 'Тіркелу' }).click();
    await expect(page.getByRole('alert')).toContainText('Бұл email бұрын тіркелген');
  });

  test('delete account asks for confirmation and removes the account', async ({ page }) => {
    await signUp(page, 'delete-me@mail.kz');
    await page.getByRole('button', { name: 'Аккаунтты жою' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Аккаунтты жою керек пе?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Аккаунтты жою' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/auth/sign-in');
    await page.getByLabel('Email').fill('delete-me@mail.kz');
    await page.getByLabel('Құпиясөз', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Кіру' }).click();
    await expect(page.getByRole('alert')).toHaveText('Email немесе құпиясөз қате.');
  });
});

test.describe('profile, search, favourites', () => {
  test('goals and settings are saved', async ({ page }) => {
    await page.goto('/profile');
    await page.getByLabel('Мақсатты балл (band)').selectOption('7');
    await expect(page.getByRole('status').filter({ hasText: 'Сақталды' })).toBeVisible();
    await page.getByRole('switch', { name: 'Жоғары контраст' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
    await page.getByText('Русский').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Профиль');
    await page.reload();
    await expect(page.getByLabel('Целевой балл (band)')).toHaveValue('7');
    await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  });

  test('search finds a lesson and keeps the query in the URL', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Іздеу' }).click();
    await page.getByLabel('Сабақтарды, мәтіндерді және тапсырмаларды іздеу').fill('passive');
    await expect(page.getByRole('status').filter({ hasText: /Табылды/ })).toBeVisible();
    await expect(page).toHaveURL(/\?q=passive$/);
    await page.getByRole('link', { name: /^Passive voice: form and use/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Passive voice: form and use');
    await page.goBack();
    await expect(page.getByLabel('Сабақтарды, мәтіндерді және тапсырмаларды іздеу')).toHaveValue('passive');

    await page.getByLabel('Сабақтарды, мәтіндерді және тапсырмаларды іздеу').fill('qqqzzz');
    await expect(page.getByRole('status').filter({ hasText: 'ештеңе табылмады' })).toBeVisible();
  });

  test('un-favouriting keeps the row until the page is reopened', async ({ page }) => {
    await page.goto('/grammar/perfect-tenses/present-perfect');
    await page.getByRole('button', { name: 'Таңдаулыларға қосу: Present Perfect' }).click();
    await page.goto('/favorites');
    const fav = page.getByRole('button', { name: 'Таңдаулыларға қосу: Present Perfect' });
    await fav.click();
    await expect(fav).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('link', { name: /Present Perfect/ })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Таңдаулылар әзірге бос')).toBeVisible();
  });

  test('no horizontal scroll at 360 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const path of ['/profile', '/search?q=essay', '/favorites', '/auth/sign-in', '/auth/sign-up', '/auth/reset']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});

test.describe('axe on account screens: 0 serious/critical', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const hc of [false, true]) {
      test(`${theme}${hc ? ' high-contrast' : ''}`, async ({ page }) => {
        test.slow();
        await setTheme(page, theme, hc);
        for (const path of ['/profile', '/search', '/search?q=passive', '/favorites', '/auth/sign-up', '/auth/reset']) {
          await page.goto(path);
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await expectNoA11yViolations(page, `${path} (${theme}${hc ? ', hc' : ''})`);
        }
        // form with errors shown
        await page.goto('/auth/sign-in');
        await page.getByRole('button', { name: 'Кіру' }).click();
        await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
        await expectNoA11yViolations(page, `/auth/sign-in with errors (${theme}${hc ? ', hc' : ''})`);
      });
    }
  }
});
