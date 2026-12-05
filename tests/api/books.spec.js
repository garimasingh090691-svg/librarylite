const { test, expect } = require('@playwright/test');

function uniqueTitle(prefix) {
  return `${prefix} ${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

test.describe('API - Books (HLD contract coverage)', () => {
  test('@KAN-33 @TC-04 GET /api/books returns an array of books (current implementation)', async ({ request }) => {
    const res = await request.get('/api/books');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
  });

  test('@KAN-33 @TC-05 POST /api/books creates a book (smoke)', async ({ request }) => {
    const title = uniqueTitle('Dune');
    const res = await request.post('/api/books', {
      data: { title, author: 'Frank Herbert', isbn: '9780441172719', year: 1965 },
    });
    expect(res.status()).toBe(201);
    const book = await res.json();
    expect(book).toMatchObject({ title, author: 'Frank Herbert', isbn: '9780441172719' });
    expect(typeof book.id).toBe('number');
  });

  test('@KAN-33 @TC-06 POST /api/books/:id/borrow borrows a book (smoke)', async ({ request }) => {
    const title = uniqueTitle('Borrowable');
    const create = await request.post('/api/books', { data: { title, author: 'A', isbn: '111', year: 2000 } });
    expect(create.status()).toBe(201);
    const created = await create.json();

    const res = await request.post(`/api/books/${created.id}/borrow`, { data: { borrower: 'Alex' } });
    expect(res.status()).toBe(200);
    const updated = await res.json();
    expect(updated.id).toBe(created.id);
    expect(updated.status).toBe('borrowed');
    expect(updated.borrower).toBe('Alex');
  });

  test('@KAN-33 @TC-07 POST /api/books/:id/return returns a book (smoke)', async ({ request }) => {
    const title = uniqueTitle('Returnable');
    const create = await request.post('/api/books', { data: { title, author: 'A', isbn: '222', year: 2001 } });
    expect(create.status()).toBe(201);
    const created = await create.json();

    const borrow = await request.post(`/api/books/${created.id}/borrow`, { data: { borrower: 'Sam' } });
    expect(borrow.status()).toBe(200);

    const res = await request.post(`/api/books/${created.id}/return`);
    expect(res.status()).toBe(200);
    const updated = await res.json();
    expect(updated.id).toBe(created.id);
    expect(updated.status).toBe('available');
    expect(updated.borrower).toBeNull();
  });
});
