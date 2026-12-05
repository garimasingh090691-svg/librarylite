const { test, expect } = require('@playwright/test');

function uniqueTitle(prefix) {
  return `${prefix} ${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function createBookViaApi(request, { title, author = 'Author', isbn = '123', year = 2000 }) {
  const res = await request.post('/api/books', { data: { title, author, isbn, year } });
  expect(res.status()).toBe(201);
  return await res.json();
}

async function borrowBookViaApi(request, id, borrower) {
  const res = await request.post(`/api/books/${id}/borrow`, { data: { borrower } });
  expect(res.status()).toBe(200);
  return await res.json();
}

test.describe('E2E - KAN-33 Safe DOM rendering', () => {
  test('@KAN-33 @TC-01 Book list renders < and > as text and no script executes', async ({ page, request }) => {
    // if XSS executes, it will set this global
    await page.addInitScript(() => {
      window.__xss_fired = false;
      window.alert = () => {
        window.__xss_fired = true;
      };
    });

    const maliciousTitle = `<img src=x onerror=alert(1)> ${uniqueTitle('xss-title')}`;
    await createBookViaApi(request, { title: maliciousTitle, author: 'A', isbn: 'XSS', year: 2002 });

    await page.goto('/');

    // The raw string should be visible (at least a substring) as text in the table
    await expect(page.locator('#books')).toContainText('<img src=x onerror=alert(1)>');

    // Ensure no element from the injection exists
    await expect(page.locator('#books img')).toHaveCount(0);

    const xssFired = await page.evaluate(() => window.__xss_fired);
    expect(xssFired).toBe(false);
  });

  test('@KAN-33 @TC-02 Borrower display is safe (no JS execution via borrower)', async ({ page, request }) => {
    await page.addInitScript(() => {
      window.__xss_fired = false;
      window.alert = () => {
        window.__xss_fired = true;
      };
    });

    const title = uniqueTitle('borrower-xss');
    const book = await createBookViaApi(request, { title, author: 'A', isbn: 'BOR', year: 2003 });
    const maliciousBorrower = '<img src=x onerror=alert(1)>';
    await borrowBookViaApi(request, book.id, maliciousBorrower);

    await page.goto('/');

    // Table should show the borrower value as literal text
    await expect(page.locator('#books')).toContainText(maliciousBorrower);
    await expect(page.locator('#books img')).toHaveCount(0);

    const xssFired = await page.evaluate(() => window.__xss_fired);
    expect(xssFired).toBe(false);
  });

  test('@KAN-33 @TC-03 Borrow/Return buttons still work after rendering change', async ({ page, request }) => {
    const title = uniqueTitle('e2e-borrow-return');
    const book = await createBookViaApi(request, { title, author: 'A', isbn: 'BTN', year: 2004 });

    await page.goto('/');

    // Find row for created book by title text
    const row = page.locator('#books tr', { hasText: title });
    await expect(row).toBeVisible();

    // Click Borrow and provide borrower in prompt
    page.once('dialog', async (dialog) => {
      await dialog.accept('Alex');
    });
    await row.getByRole('button', { name: 'Borrow' }).click();

    // After reload, the row should reflect borrowed status
    await expect(row).toContainText('Borrowed');
    await expect(row).toContainText('Alex');

    // Click Return
    await row.getByRole('button', { name: 'Return' }).click();
    await expect(row).toContainText('Available');
  });
});
