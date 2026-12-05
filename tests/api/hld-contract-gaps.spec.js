const { test, expect } = require('@playwright/test');

test.describe('API - HLD endpoints not yet implemented on main (contract gaps)', () => {
  test('@KAN-33 @TC-08 GET /api/health is not implemented yet (expected 404)', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.status()).toBe(404);
  });

  test('@KAN-33 @TC-09 GET /api/books/:id is not implemented yet (expected 404)', async ({ request }) => {
    const res = await request.get('/api/books/1');
    expect(res.status()).toBe(404);
  });

  test('@KAN-33 @TC-10 PUT /api/books/:id is not implemented yet (expected 404)', async ({ request }) => {
    const res = await request.put('/api/books/1', { data: { title: 'New Title' } });
    expect(res.status()).toBe(404);
  });

  test('@KAN-33 @TC-11 DELETE /api/books/:id is not implemented yet (expected 404)', async ({ request }) => {
    const res = await request.delete('/api/books/1');
    expect(res.status()).toBe(404);
  });
});
