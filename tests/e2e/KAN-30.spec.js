const { test, expect } = require('@playwright/test');

test.describe('E2E - Create book (KAN-30)', () => {
  test('TC-07 @KAN-30 Add form can create a book and list updates', async ({ page }) => {
    await page.goto('/');

    const title = `E2E-${Date.now()}`;
    await page.fill('input[name="title"]', title);
    await page.fill('input[name="author"]', 'E2E Author');
    await page.fill('input[name="isbn"]', '9999999999');
    await page.fill('input[name="year"]', '2001');

    await page.click('#add-form button[type="submit"]');

    // Verify a row exists with the title text
    await expect(page.locator('#books')).toContainText(title);
  });
});
