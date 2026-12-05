const { test, expect } = require('@playwright/test');

// Helpers
async function createBook(request, overrides = {}) {
  const payload = {
    title: 'Dune',
    author: 'Frank Herbert',
    isbn: '9780441172719',
    year: 1965,
    ...overrides,
  };

  const res = await request.post('/api/books', { data: payload });
  return { res, payload };
}

test.describe('API - Books (KAN-30, KAN-31)', () => {
  test('TC-01 @KAN-30 Create book succeeds with valid payload', async ({ request }) => {
    const { res } = await createBook(request);

    expect(res.status(), 'status').toBe(201);
    const body = await res.json();
    expect(body).toHaveProperty('id');
    expect(typeof body.id).toBe('number');
  });

  test('TC-02 @KAN-31 Borrowing an available book sets status and borrower', async ({ request }) => {
    const { res: createRes } = await createBook(request, {
      title: `Borrowable-${Date.now()}`,
    });
    const created = await createRes.json();

    const borrower = 'Alex';
    const borrowRes = await request.post(`/api/books/${created.id}/borrow`, {
      data: { borrower },
    });

    expect(borrowRes.status()).toBe(200);
    const borrowed = await borrowRes.json();
    expect(borrowed.status).toBe('borrowed');
    expect(borrowed.borrower).toBe(borrower);
  });

  test('TC-03 @KAN-31 Returning a borrowed book clears borrower and sets available', async ({ request }) => {
    const { res: createRes } = await createBook(request, {
      title: `Returnable-${Date.now()}`,
    });
    const created = await createRes.json();

    await request.post(`/api/books/${created.id}/borrow`, {
      data: { borrower: 'Alex' },
    });

    const retRes = await request.post(`/api/books/${created.id}/return`);
    expect(retRes.status()).toBe(200);
    const returned = await retRes.json();
    expect(returned.status).toBe('available');
    expect(returned.borrower).toBeNull();
  });
});
