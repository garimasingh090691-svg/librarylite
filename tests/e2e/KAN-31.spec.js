const { test, expect } = require('@playwright/test');

async function ensureAtLeastOneBook(page) {
  await page.goto('/');
  await page.waitForSelector('#books');

  const rows = page.locator('#books tr');
  if ((await rows.count()) > 0) return;

  await page.fill('input[name="title"]', `Seed-${Date.now()}`);
  await page.fill('input[name="author"]', 'QA');
  await page.fill('input[name="isbn"]', '1234567890');
  await page.fill('input[name="year"]', '2000');
  await page.click('#add-form button[type="submit"]');

  await expect(page.locator('#books tr')).toHaveCount(1);
}

test.describe('E2E - Borrow/Return (KAN-31)', () => {
  test('TC-06 @KAN-31 Existing borrow/return buttons still work via UI', async ({ page }) => {
    await ensureAtLeastOneBook(page);

    // Find a row with Borrow button; if none, return first then borrow.
    const borrowButtons = page.locator('#books button', { hasText: 'Borrow' });
    if ((await borrowButtons.count()) === 0) {
      const returnBtn = page.locator('#books button', { hasText: 'Return' }).first();
      await returnBtn.click();
      await page.waitForTimeout(200);
    }

    page.once('dialog', async (dialog) => {
      await dialog.accept('Alex');
    });

    await page.locator('#books button', { hasText: 'Borrow' }).first().click();

    // After reload, row should show Return for borrowed item
    await expect(page.locator('#books button', { hasText: 'Return' }).first()).toBeVisible();

    await page.locator('#books button', { hasText: 'Return' }).first().click();
    await expect(page.locator('#books button', { hasText: 'Borrow' }).first()).toBeVisible();
  });
});
