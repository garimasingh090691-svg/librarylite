# LibraryLite

A small web app that a community library uses to keep track of its books and who has borrowed them.

## Features

- List all books with their status
- Add a new book
- Borrow a book (enter the borrower's name)
- Return a borrowed book

## Tech

- Node.js (built-in `http` and `node:sqlite` modules, no external dependencies)
- SQLite database stored in `data/library.db`
- Plain HTML/CSS/JavaScript frontend in `public/`

## Run locally

Requires Node.js 22.5 or later.

```bash
npm start
```

Open http://localhost:3000

The database is created and filled with sample books on first run. To start over:

```bash
npm run db:reset
```

## API

| Method | Path | Body |
|---|---|---|
| GET | `/api/books` | – |
| POST | `/api/books` | `{ title, author, isbn, year }` |
| POST | `/api/books/:id/borrow` | `{ borrower }` |
| POST | `/api/books/:id/return` | – |
