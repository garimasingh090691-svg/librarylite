-- LibraryLite schema (SQLite)

CREATE TABLE IF NOT EXISTS books (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT,
  author      TEXT,
  isbn        TEXT,
  year        INTEGER,
  status      TEXT DEFAULT 'available',
  borrower    TEXT,
  created_at  TEXT DEFAULT CURRENT_TIMESTAMP
);
