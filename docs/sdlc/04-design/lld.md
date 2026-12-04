---
phase: 04-design
inputs:
  - docs/sdlc/02-requirements.md
  - docs/sdlc/03-implementation-plan.md
epic: KAN-2
confluence: https://epam-team-osamc77r.atlassian.net/wiki/spaces/Codemie/pages/1114113/LibraryLite+v2+LLD+SDLC-04
---

Confluence: https://epam-team-osamc77r.atlassian.net/wiki/spaces/Codemie/pages/1114113/LibraryLite+v2+LLD+SDLC-04

# LibraryLite v2 — Low-level design (LLD)

## Database changes (SQLite)

### Rationale
- Enable safe update tracking and better query performance (**KAN-35**, **KAN-36**).
- Keep schema minimal; no new tables (audit trail out of scope).

### Migration SQL
```sql
-- 04-design migration

PRAGMA foreign_keys = ON;

-- Add updated_at
ALTER TABLE books ADD COLUMN updated_at TEXT DEFAULT CURRENT_TIMESTAMP;

-- Indexes to support search/filter/sort (best-effort for SQLite)
CREATE INDEX IF NOT EXISTS idx_books_status ON books(status);
CREATE INDEX IF NOT EXISTS idx_books_title  ON books(title);
CREATE INDEX IF NOT EXISTS idx_books_author ON books(author);
CREATE INDEX IF NOT EXISTS idx_books_isbn   ON books(isbn);
```

Notes:
- SQLite `ALTER TABLE ... ADD COLUMN` is supported.
- `updated_at` will be updated by application logic on mutation (no triggers, keep simple).

## Validation rules

### Common
- All input strings are trimmed.
- Max lengths (defense-in-depth, stored XSS + storage):
  - `title`, `author`: 1..200 chars
  - `isbn`: 10..17 chars (digits and hyphens allowed)
  - `borrower`: 1..100 chars
- `year`: integer between 1450 and (currentYear + 1)

### Endpoint-specific

#### GET `/api/books` (**KAN-35**, **KAN-30**)
- `q`: optional, 1..100
- `status`: optional enum: `available` | `borrowed`
- `sort`: optional enum: `id` | `title` | `author` | `year` | `created_at`
- `order`: optional enum: `asc` | `desc`
- `page`: integer >= 1 (default 1)
- `pageSize`: integer 1..100 (default 25)

#### POST/PUT `/api/books` (**KAN-30**, **KAN-36**)
- Require at least `title`.
- `author`, `isbn`, `year` optional but if present must validate.

#### POST `/api/books/:id/borrow` (**KAN-31**, **KAN-30**)
- `borrower` required.
- Book must exist.
- Book must be `available` else 409.

#### POST `/api/books/:id/return` (**KAN-31**, **KAN-30**)
- Book must exist.
- Book must be `borrowed` else 409.

#### DELETE `/api/books/:id` (**KAN-36**, **KAN-31**)
- Book must exist.
- Book must be `available` to delete (prevents deleting currently lent items).

## Error codes

| HTTP | code | When | Stories |
|---:|---|---|---|
| 400 | `INVALID_JSON` | Body is not valid JSON | KAN-30 |
| 400 | `INVALID_INPUT` | Payload validation fails | KAN-30 |
| 400 | `INVALID_QUERY` | Query validation fails | KAN-35, KAN-30 |
| 401 | `UNAUTHORIZED` | Missing/invalid Basic auth | KAN-34 |
| 403 | `FORBIDDEN` | Reserved (future roles) | – |
| 404 | `BOOK_NOT_FOUND` | Book id not found | KAN-31, KAN-36 |
| 409 | `INVALID_STATE` | Borrow/return invalid transition | KAN-31 |
| 409 | `BOOK_NOT_DELETABLE` | Attempt delete while borrowed | KAN-36 |
| 413 | `PAYLOAD_TOO_LARGE` | Body exceeds limit | KAN-30 |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Non-JSON sent to JSON endpoints | KAN-30 |
| 503 | `AUTH_NOT_CONFIGURED` | Staff creds missing in env | KAN-34 |
| 500 | `INTERNAL_ERROR` | Unhandled server error | KAN-30 |

## Sequence diagrams

### Borrow flow (KAN-31, KAN-34, KAN-30)
```mermaid
sequenceDiagram
  participant U as Staff UI
  participant S as Server
  participant V as Validation/Auth
  participant B as Books service
  participant D as SQLite

  U->>S: POST /api/books/:id/borrow {borrower} + Basic
  S->>V: authenticate()
  alt auth missing/invalid
    V-->>S: UNAUTHORIZED
    S-->>U: 401 {error}
  else auth ok
    S->>V: validateId + validateBorrower
    alt invalid input
      V-->>S: INVALID_INPUT
      S-->>U: 400 {error}
    else valid
      S->>B: borrow(id, borrower)
      B->>D: SELECT book by id
      alt not found
        D-->>B: none
        B-->>S: BOOK_NOT_FOUND
        S-->>U: 404 {error}
      else found
        B->>D: if status != available => conflict
        alt status borrowed
          D-->>B: current row
          B-->>S: INVALID_STATE
          S-->>U: 409 {error}
        else status available
          B->>D: UPDATE status=borrowed, borrower=?, updated_at=now
          D-->>B: ok
          B->>D: SELECT updated row
          D-->>B: Book
          B-->>S: Book
          S-->>U: 200 Book
        end
      end
    end
  end
```

### Return flow (KAN-31, KAN-34, KAN-30)
```mermaid
sequenceDiagram
  participant U as Staff UI
  participant S as Server
  participant V as Validation/Auth
  participant B as Books service
  participant D as SQLite

  U->>S: POST /api/books/:id/return + Basic
  S->>V: authenticate()
  alt auth missing/invalid
    V-->>S: UNAUTHORIZED
    S-->>U: 401 {error}
  else auth ok
    S->>V: validateId
    alt invalid id
      V-->>S: INVALID_INPUT
      S-->>U: 400 {error}
    else valid
      S->>B: return(id)
      B->>D: SELECT book by id
      alt not found
        D-->>B: none
        B-->>S: BOOK_NOT_FOUND
        S-->>U: 404 {error}
      else found
        alt status available
          B-->>S: INVALID_STATE
          S-->>U: 409 {error}
        else status borrowed
          B->>D: UPDATE status=available, borrower=NULL, updated_at=now
          B->>D: SELECT updated row
          D-->>B: Book
          B-->>S: Book
          S-->>U: 200 Book
        end
      end
    end
  end
```

## Query design for list endpoint (KAN-35)

Pseudo-SQL (parameterized):
```sql
SELECT *
FROM books
WHERE 1=1
  AND (?q IS NULL OR title LIKE ?qLike OR author LIKE ?qLike OR isbn LIKE ?qLike)
  AND (?status IS NULL OR status = ?status)
ORDER BY <validated sort column> <validated order>
LIMIT ?pageSize OFFSET ?offset;

SELECT COUNT(1)
FROM books
WHERE 1=1
  AND (...same filters...);
```

Notes:
- Sort column is allowlisted to prevent SQL injection.
- `qLike = '%' || q || '%'`.
