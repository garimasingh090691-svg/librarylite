// Book operations

function list(db) {
  return db.prepare('SELECT * FROM books ORDER BY id').all();
}

function add(db, book) {
  const result = db
    .prepare('INSERT INTO books (title, author, isbn, year) VALUES (?, ?, ?, ?)')
    .run(book.title ?? null, book.author ?? null, book.isbn ?? null, book.year ?? null);
  return db.prepare('SELECT * FROM books WHERE id = ?').get(result.lastInsertRowid);
}

function borrow(db, id, borrower) {
  db.prepare("UPDATE books SET status = 'borrowed', borrower = ? WHERE id = ?").run(borrower ?? null, id);
  return db.prepare('SELECT * FROM books WHERE id = ?').get(id);
}

function giveBack(db, id) {
  db.prepare("UPDATE books SET status = 'available', borrower = NULL WHERE id = ?").run(id);
  return db.prepare('SELECT * FROM books WHERE id = ?').get(id);
}

module.exports = { list, add, borrow, giveBack };
