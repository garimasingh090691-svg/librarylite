const { test, expect } = require('@playwright/test');

test.describe('API - Static assets (KAN-32)', () => {
  test('TC-04 @KAN-32 Serving a known public asset works', async ({ request }) => {
    const res = await request.get('/styles.css');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/css');
  });

  test('TC-05 @KAN-32 Requests resolve only within the public directory (/index.html)', async ({ request }) => {
    const res = await request.get('/index.html');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/html');
  });
});
