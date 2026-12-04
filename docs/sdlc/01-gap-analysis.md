---
phase: 01-gap-analysis
inputs:
  - source code (branch: main)
epic: KAN-2
---

# LibraryLite — SDLC Phase 01: Gap analysis

## Current state

### Product features (as implemented)
- List all books in the library with status (available/borrowed) and borrower name when borrowed.
- Add a new book (title, author, isbn, year).
- Borrow a book by entering a borrower name.
- Return a borrowed book.

Evidence:
- UI flows: `public/app.js` (load list, add, borrow, return)
- API: `src/server.js`
- DB access: `src/books.js`
- Schema & seed data: `db/schema.sql`, `db/seed.sql`

### API endpoints (as implemented)

| Method | Path | Request body | Response | Notes |
|---|---|---|---|---|
| GET | `/api/books` | – | JSON array of all book rows | No pagination/filtering. |
| POST | `/api/books` | `{ title, author, isbn, year }` | JSON created book row | No validation/sanitization. |
| POST | `/api/books/:id/borrow` | `{ borrower }` | JSON updated book row | Does not check current status; can “borrow” already borrowed book. |
| POST | `/api/books/:id/return` | – | JSON updated book row | Does not check current status; returns even if already available. |

Evidence: `src/server.js` routes and dispatch.

### Data model (SQLite)

**Table: `books`**

| Column | Type | Constraints/Defaults | Meaning |
|---|---|---|---|
| id | INTEGER | PK, AUTOINCREMENT | Book identifier |
| title | TEXT | nullable | Book title |
| author | TEXT | nullable | Book author |
| isbn | TEXT | nullable | ISBN |
| year | INTEGER | nullable | Published year |
| status | TEXT | default `'available'` | Lending status (`available`/`borrowed` used by app) |
| borrower | TEXT | nullable | Borrower display name when borrowed |
| created_at | TEXT | default `CURRENT_TIMESTAMP` | Row creation timestamp |

Evidence: `db/schema.sql`.

## Gaps

| ID | Category | Gap | Evidence (file:line) | Impact | Priority |
|---|---|---|---|---|---|
| GAP-01 | Data/validation | No server-side validation for `POST /api/books` fields (allows empty/invalid year/ISBN). | `src/server.js:33-37`; `src/books.js:8-13`; schema allows NULLs `db/schema.sql:3-11` | Bad data quality; downstream UX issues; harder reporting/search. | High |
| GAP-02 | Data/validation | No validation for borrower on borrow; `borrower` can be null/empty; also no check that book exists. | `src/server.js:40-44`; `src/books.js:16-19` | Can create “borrowed by null”; confusing UI; silent failures when id not found. | High |
| GAP-03 | Functional | Borrow/return operations do not enforce state transitions (can borrow an already borrowed book; can return an available book). | `src/books.js:16-25` | Incorrect inventory status; borrower overwritten; audit unreliable. | High |
| GAP-04 | Functional | Missing book update/delete endpoints and UI actions. | API only implements list/add/borrow/return: `src/server.js:29-52`; UI only has add/borrow/return: `public/app.js:1-47` | Staff cannot correct mistakes or remove duplicates; operational friction. | Medium |
| GAP-05 | Functional | No search, filtering, sorting, or pagination (API returns all rows; UI renders all rows). | `src/books.js:4`; `public/app.js:2-18` | Poor performance as catalog grows; hard to find items. | Medium |
| GAP-06 | Security | No authentication/authorization; any user with network access can add/borrow/return. | No auth checks anywhere in `src/server.js` | Unauthorized manipulation of catalog; data integrity risk. | High |
| GAP-07 | Security | Stored XSS risk: user-provided strings are inserted into DOM via `innerHTML` without escaping. | `public/app.js:3-18` | Malicious title/author/borrower can execute script in browsers of users. | High |
| GAP-08 | Security | No CSRF protection; state-changing endpoints accept POST without origin checks or tokens. | `src/server.js:33-52` | Cross-site requests could change state if app is reachable in same browser context. | Medium |
| GAP-09 | Security | Request body parsing lacks safeguards: unbounded body size; JSON parse errors not handled per-request (could throw). | `src/server.js:16-22` | DoS risk via large payload; noisy 500s on malformed JSON. | Medium |
| GAP-10 | Engineering | No automated tests (unit/integration) for API and DB operations. | No `test/` and no test scripts in `package.json` | Regression risk; changes are manual/unsafe. | Medium |
| GAP-11 | Engineering | No structured logging/observability; errors logged only with `console.log(e)` and generic 500 response. | `src/server.js:57-60` | Hard to troubleshoot production issues; poor supportability. | Low |
| GAP-12 | Engineering | Static file serving does not prevent path traversal (uses `path.join(PUBLIC_DIR, file)` with user-controlled path). | `src/server.js:24-32` | Potential disclosure of unintended files on server depending on runtime path resolution. | High |

## Enhancements

| ID | Title | Closes gaps | Value | Priority |
|---|---|---|---|---|
| ENH-01 | Add server-side validation + consistent error responses (400/404/409) | GAP-01, GAP-02, GAP-03, GAP-09 | Prevents bad data; clearer UX; safer API usage. | High |
| ENH-02 | Enforce lending state transitions + existence checks | GAP-02, GAP-03 | Data integrity for lending; eliminates accidental overwrites. | High |
| ENH-03 | Secure static file serving (normalize path, restrict to public dir) | GAP-12 | Prevents unintended file disclosure; baseline hardening. | High |
| ENH-04 | Fix stored XSS by escaping or using safe DOM APIs (no `innerHTML` templating) | GAP-07 | Protects users from script injection via catalog data. | High |
| ENH-05 | Add basic authentication/authorization for staff actions | GAP-06 | Protects catalog/lending operations from unauthorized use. | High |
| ENH-06 | Add catalog search/filter/sort + pagination support (API + UI) | GAP-05 | Better usability and scalability as library grows. | Medium |
| ENH-07 | Add edit/delete book capabilities (API + UI) | GAP-04 | Allows correcting mistakes and maintaining catalog quality. | Medium |
| ENH-08 | Add automated tests (books module + API smoke tests) | GAP-10 | Reduces regression risk; speeds up change delivery. | Medium |

## Out of scope

- Fine-grained roles/permissions (beyond “staff vs public”): deferred to avoid over-design before basic auth is in place.
- Full audit trail/history (who borrowed/returned when): valuable but requires a new table and more UI; deferred until state transitions and auth are implemented.
- Production deployment concerns (HTTPS termination, reverse proxy config, backups/replication): environment-specific and not present in current repo; deferred to a dedicated ops phase.
