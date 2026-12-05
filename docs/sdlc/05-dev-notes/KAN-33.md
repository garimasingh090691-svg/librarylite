---
phase: 05-development
story: KAN-33
inputs:
  - docs/sdlc/02-requirements.md
  - docs/sdlc/03-implementation-plan.md
  - docs/sdlc/04-design/hld.md
  - docs/sdlc/04-design/lld.md
---

# KAN-33 - Fix stored XSS in UI rendering

## Summary

STORY-04 (closes GAP-07). `loadBooks()` in `public/app.js` built table rows as an HTML string and assigned it to `innerHTML`, so book titles, authors, ISBNs and borrower names were parsed as HTML. Rows are now built with `document.createElement` and all data is assigned via `textContent`. The inline `onclick` attributes are gone; Borrow/Return buttons are created with `createElement` and wired with `addEventListener` (closing over the numeric book id). The table body is replaced with `replaceChildren`. Null/undefined fields (for example a missing year or ISBN) render as an empty cell. The borrow, return and add flows and the `GET /api/books` response shape are unchanged.

## Files changed

- `public/app.js` - safe DOM rendering (new helpers `cell` and `actionButton`, rewritten `loadBooks`).
- `docs/sdlc/05-dev-notes/KAN-33.md` - this file.

No backend, DB or `public/index.html` changes.

Review follow-ups (PR #6): `loadBooks()` now checks `res.ok`, catches fetch/JSON failures and verifies the body is an array, showing a message row in the table instead of failing silently. `borrowBook()` returns on Cancel, trims the name, rejects an empty name with an alert, sends the trimmed value, and alerts on a non-2xx response before reloading. Action buttons use `type="button"`. Error text is rendered with `textContent`/`alert`, never as HTML.

Second review round: `returnBook()` now mirrors `borrowBook()` (try/catch, `res.ok` check, alert on failure, no reload on error). `errorMessage()` reads `error`, then `message`, then `code` from the JSON body (LLD error codes), and falls back to `statusText` plus status. The error row's `colSpan` is taken from the header cell count instead of a hard-coded 7.

## Design deviations

None.

## How to test

Static check:

1. `grep -n "innerHTML\|onclick" public/app.js public/index.html` returns no matches.
2. `node --check public/app.js` passes.

API-level check (stored strings remain literal):

1. `npm start` (http://localhost:3000).
2. `curl -X POST localhost:3000/api/books -H 'Content-Type: application/json' -d '{"title":"<img src=x onerror=alert(1)>","author":"A","isbn":"1","year":2000}'`
3. `curl -X POST localhost:3000/api/books/<id of another available book>/borrow -H 'Content-Type: application/json' -d '{"borrower":"<script>alert(1)</script>"}'`
4. `curl localhost:3000/api/books` returns both strings unchanged.

Manual browser XSS check:

1. Open http://localhost:3000 after the steps above (or add the title `<img src=x onerror=alert(1)>` through the Add form).
2. Expected: the title `<img src=x onerror=alert(1)>` and the status `Borrowed by <script>alert(1)</script>` are shown as literal text; no alert dialog appears and no broken image is inserted.
3. Click Borrow on an available book, enter a name; after the reload the status shows `Borrowed by <name>` and the button is Return.
4. Click Return; the status goes back to Available and the button is Borrow.
5. Add a book with an empty year or ISBN; the cell is empty (no "null"/"undefined").

Cleanup: `npm run db:reset` (the DB is under the git-ignored `data/` directory).
