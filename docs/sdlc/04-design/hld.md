---
phase: 04-design
inputs:
  - docs/sdlc/02-requirements.md
  - docs/sdlc/03-implementation-plan.md
epic: KAN-2
confluence: https://epam-team-osamc77r.atlassian.net/wiki/spaces/Codemie/pages/1081345/LibraryLite+v2+HLD+SDLC-04
---

Confluence: https://epam-team-osamc77r.atlassian.net/wiki/spaces/Codemie/pages/1081345/LibraryLite+v2+HLD+SDLC-04

# LibraryLite v2 — High-level design (HLD)

## Modules

### Server (`src/server.js`) — routing + middleware
Serves:
- API routes under `/api/*`
- Static assets under `/` (from `public/`)

Adds cross-cutting concerns:
- Body parsing with size limit (**KAN-30**)
- Authentication gate for staff endpoints (**KAN-34**)
- Consistent error responses (**KAN-30**)
- Secure static serving (**KAN-32**)

### Books service (`src/books.js`) — DB operations
Responsibilities:
- CRUD for books (**KAN-36**)
- Lending actions borrow/return with state enforcement (**KAN-31**)
- List with filtering/search/sort/pagination (**KAN-35**)

### Validation (`src/validation.js` new)
Responsibilities (**KAN-30**, **KAN-31**, **KAN-35**, **KAN-36**):
- Validate IDs, payloads, query params
- Normalize inputs (trim strings)

### Auth (`src/auth.js` new)
Responsibilities (**KAN-34**):
- Parse `Authorization: Basic ...`
- Compare with env credentials using timing-safe compare

### Frontend
Screens (served as static HTML):
- Catalog (list/search/sort/pagination + actions) (**KAN-35**, **KAN-36**, **KAN-31**, **KAN-33**, **KAN-34**)
- Add/Edit book form (**KAN-36**, **KAN-30**, **KAN-33**, **KAN-34**)

## API contract

Conventions
- `Content-Type: application/json` for API.
- Staff-only endpoints require Basic auth.
- Errors use `{ error: { code, message, details? } }`.

### Contract table

| Method | Path | Request | Response | Errors | Stories |
|---|---|---|---|---|---|
| GET | `/api/health` | – | `{ ok: true }` | – | KAN-37 |
| GET | `/api/books` | Query: `q`, `status`, `sort`, `order`, `page`, `pageSize` | `{ items: Book[], page, pageSize, total }` | `INVALID_QUERY` | KAN-35, KAN-30 |
| GET | `/api/books/:id` | – | `Book` | `BOOK_NOT_FOUND` | KAN-36 |
| POST | `/api/books` | `{ title, author, isbn, year }` | `Book` | `INVALID_INPUT` | KAN-30, KAN-36, KAN-34 |
| PUT | `/api/books/:id` | `{ title, author, isbn, year }` | `Book` | `BOOK_NOT_FOUND`, `INVALID_INPUT` | KAN-36, KAN-30, KAN-34 |
| DELETE | `/api/books/:id` | – | `{ ok: true }` | `BOOK_NOT_FOUND`, `BOOK_NOT_DELETABLE` | KAN-36, KAN-31, KAN-34 |
| POST | `/api/books/:id/borrow` | `{ borrower }` | `Book` | `BOOK_NOT_FOUND`, `INVALID_INPUT`, `INVALID_STATE` | KAN-31, KAN-30, KAN-34 |
| POST | `/api/books/:id/return` | – | `Book` | `BOOK_NOT_FOUND`, `INVALID_STATE` | KAN-31, KAN-30, KAN-34 |

#### Book shape
```json
{
  "id": 1,
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": "9780132350884",
  "year": 2008,
  "status": "available",
  "borrower": null,
  "created_at": "2026-01-01 10:11:12",
  "updated_at": "2026-01-01 10:11:12"
}
```

## Staff-only policy (KAN-34)
- **Staff-only:** POST/PUT/DELETE `/api/books`, POST borrow/return.
- **Public:** GET `/api/books`, GET `/api/books/:id`.

Rationale: catalog browsing remains open; any mutation requires staff.
