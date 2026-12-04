---
phase: 03-implementation-plan
inputs:
  - 01-gap-analysis.md
  - 02-requirements.md
epic: KAN-2
---

# LibraryLite — SDLC Phase 03: Implementation plan

This plan sequences and decomposes the Jira stories defined in **SDLC Phase 02** for epic **KAN-2**.

## Scope

### In scope (this release)

| Jira | Story | Notes |
|---|---|---|
| **KAN-30** | Server-side validation + consistent API errors | Foundation for safe API changes and predictable client behavior. |
| **KAN-31** | Enforce lending state transitions + existence checks | Data integrity for borrow/return flows. |
| **KAN-32** | Secure static file serving | Path traversal hardening. |
| **KAN-33** | Fix stored XSS in UI rendering | Replace unsafe DOM rendering. |
| **KAN-34** | Basic authentication/authorization for staff actions | Protect all write operations. |
| **KAN-35** | Search/filter/sort + pagination (API + UI) | Catalog usability/scalability. |
| **KAN-36** | Edit/delete books (API + UI) | Catalog maintenance capabilities. |
| **KAN-37** | Automated tests (books module + API smoke tests) | Regression protection for the above. |

### Out of scope (explicitly deferred)

- Any work listed as “Out of scope” in `docs/sdlc/01-gap-analysis.md` (roles/permissions beyond staff vs public, audit trail/history table, production deployment concerns).
- Advanced observability/logging beyond what is needed to support the stories above.
- CSRF protection beyond minimal origin checks (if needed) — not included in the ENH list for this release.

## Sequence

Dependencies and recommended order (database first, then API, then UI):

1. **KAN-30 (API validation & error shape)**
   - Establish shared request parsing, validation helpers, and error response format.
   - Enables other endpoints to return consistent 400/404/409 responses.
2. **KAN-31 (lending state transitions)**
   - Builds on KAN-30 error handling and existence checks.
   - Primarily API + DB access-layer logic.
3. **KAN-36 (edit/delete endpoints)**
   - Adds new write APIs; should use the same validation/error format.
4. **KAN-35 (search/filter/sort/pagination)**
   - Mostly read-path; impacts DB query building and the UI list experience.
5. **KAN-34 (basic auth for staff write actions)**
   - Can be implemented earlier, but recommended after core endpoints behave correctly.
   - Once added, it will gate write endpoints and require UI changes.
6. **KAN-32 (secure static file serving)**
   - Independent hardening; can be done in parallel with API work.
7. **KAN-33 (XSS fix in UI)**
   - Should happen before expanding UI features (edit/delete/search UI).
8. **KAN-37 (automated tests)**
   - Start early by scaffolding test harness, but complete after endpoints/UI settle.
   - Add tests iteratively per story as changes land.

## Milestones

| Milestone | Stories | Estimate (points) | Exit criteria |
|---|---|---:|---|
| M1 — API safety baseline | KAN-30, KAN-31 | 8 | Validation added for create/borrow/return; consistent 400/404/409/500 JSON errors; borrow/return enforce state transitions; manual API smoke pass via curl. |
| M2 — Catalog management APIs | KAN-36 | 5 | PUT/PATCH for update and DELETE implemented; validation + errors consistent; UI not yet required. |
| M3 — Catalog discovery | KAN-35 | 5 | `/api/books` supports query params for search/filter/sort/pagination; UI can drive the new behavior; defaults preserved (no params = current behavior). |
| M4 — Security hardening | KAN-34, KAN-32, KAN-33 | 13 | Static serving path-safe; UI rendering safe (no `innerHTML` templating of user data); staff-only write APIs protected via basic auth; unauthorized requests return 401/403; UI prompts/handles auth. |
| M5 — Test coverage | KAN-37 | 5 | Automated tests added for core flows and negative cases; `npm test` (or node-based test runner) passes locally; CI-ready scripts included in `package.json`. |

> Point totals are based on SDLC Phase 02 story estimates (sum = 36).

## Work breakdown

> Notes about current architecture: single-process Node.js http server (`src/server.js`), SQLite via `node:sqlite` (`src/db.js` + `src/books.js`), and a single-page vanilla JS UI (`public/app.js`).

### KAN-30 — Server-side validation + consistent API errors

**Files to change / create**
- **Change:** `src/server.js`
  - Add safe JSON parsing with per-request error handling.
  - Add request size limit (e.g., 1MB) to mitigate GAP-09.
  - Add helper to send structured errors consistently (e.g., `{ error: { code, message, details? } }`).
- **Change:** `src/books.js`
  - Add functions that return “not found” / “conflict” signals to the server layer, or throw typed errors.
- **Create (recommended):** `src/http.js` (or `src/utils/http.js`)
  - `readJsonBody(req, { maxBytes })`
  - `sendJson(res, status, payload)`
  - `sendError(res, status, code, message, details)`
- **Create (recommended):** `src/validation.js`
  - `validateCreateBook(body)` (title/author required? isbn format? year numeric range)
  - `validateBorrower(body)`

**DB changes**
- None required for correctness, but consider follow-up hardening (optional, within story if specified in requirements):
  - Add NOT NULL constraints or CHECK constraints for `status`.

**Tests needed**
- New tests for:
  - POST `/api/books` with missing/invalid fields → 400
  - Borrow with missing borrower → 400
  - Malformed JSON → 400 (not 500)
  - Large payload → 413 or 400 (depending on design)

### KAN-31 — Enforce lending state transitions + existence checks

**Files to change / create**
- **Change:** `src/books.js`
  - Add `getById(db, id)`.
  - Update `borrow(db, id, borrower)` to:
    - return 404 if book missing
    - return 409 if status already `borrowed`
    - otherwise update status + borrower.
  - Update `giveBack(db, id)` to:
    - return 404 if missing
    - return 409 if already `available`
    - otherwise clear borrower + set available.
- **Change:** `src/server.js`
  - Map not-found/conflict outcomes to 404/409.

**DB changes**
- Optional (recommended) constraint:
  - CHECK `status IN ('available','borrowed')`.

**Tests needed**
- Borrow an available book succeeds.
- Borrow an already borrowed book → 409.
- Return an available book → 409.
- Borrow/return non-existent id → 404.

### KAN-32 — Secure static file serving (path normalization)

**Files to change / create**
- **Change:** `src/server.js`
  - Replace naive `path.join(PUBLIC_DIR, file)` with:
    - `decodeURIComponent`, strip query string already done.
    - `path.normalize` and reject paths containing `..` traversal.
    - Ensure resolved path starts with `PUBLIC_DIR`.
  - Consider explicit allowlist of extensions and default `index.html`.

**DB changes**
- None.

**Tests needed**
- Request `/../db/schema.sql` (or encoded traversal) returns 404/403 and does not leak file.

### KAN-33 — Fix stored XSS in UI rendering

**Files to change / create**
- **Change:** `public/app.js`
  - Remove `innerHTML` row templating.
  - Build DOM nodes with `document.createElement` and assign via `textContent`.
  - Ensure borrower/status strings are built without HTML concatenation.
- **Change (if needed):** `public/index.html`
  - Add containers for new UI elements (search, pagination, edit modal), but keep minimal for this story.

**DB changes**
- None.

**Tests needed**
- Lightweight UI safety check (manual) + automated test if using DOM test harness (optional).
- Ensure that a title like `<img src=x onerror=alert(1)>` is rendered as text, not executed.

### KAN-34 — Basic authentication/authorization for staff actions

**Design decision (recommended)**
- Use HTTP Basic Auth for write endpoints only:
  - Staff actions: `POST /api/books`, `POST /api/books/:id/borrow`, `POST /api/books/:id/return`, plus new update/delete endpoints.
  - Read-only: `GET /api/books` and static files remain public.
- Credentials loaded from env vars (e.g., `STAFF_USER`, `STAFF_PASS`) with safe defaults for local dev.

**Files to change / create**
- **Create:** `src/auth.js`
  - Parse `Authorization: Basic ...` header, constant-time compare.
  - `requireStaff(req, res)` or `isStaff(req)` helper.
- **Change:** `src/server.js`
  - Gate staff endpoints; return 401 with `WWW-Authenticate` header.
- **Change:** `public/app.js`
  - Add a minimal “staff login” prompt flow or store credentials in memory for session.
  - Ensure fetch calls include `Authorization` header for staff endpoints.

**DB changes**
- None.

**Tests needed**
- Unauthenticated write requests → 401.
- Wrong credentials → 401.
- Correct credentials allow write.

### KAN-35 — Search/filter/sort + pagination support (API + UI)

**API design (recommended, compatible defaults)**
- `GET /api/books` accepts optional query params:
  - `q` (search in title/author/isbn)
  - `status` (`available|borrowed`)
  - `sort` (`id|title|author|year|status`) and `order` (`asc|desc`)
  - `page` (1-based) and `pageSize` (bounded, e.g., max 100)
- Response either:
  - (Preferred) `{ items: [...], page, pageSize, total }`
  - or keep array response when no pagination params (but this increases complexity).

**Files to change / create**
- **Change:** `src/books.js`
  - Add `list(db, options)` with dynamic SQL construction using parameter binding.
  - Add `count(db, options)` for pagination total.
- **Change:** `src/server.js`
  - Parse query string (`URL` class).
  - Validate params and return 400 for invalid values.
- **Change:** `public/index.html`, `public/app.js`
  - Add search input, status filter dropdown, sortable headers, pagination controls.
  - Update `loadBooks()` to send query params and render based on response shape.

**DB changes**
- Optional indexes for performance (recommended if story allows DB change):
  - `CREATE INDEX IF NOT EXISTS idx_books_status ON books(status);`
  - Consider index on `title`/`author` if needed (SQLite LIKE queries may not use them unless configured).

**Tests needed**
- API tests for:
  - status filter works
  - pagination returns correct number of items and stable ordering
  - invalid params → 400

### KAN-36 — Edit/delete books (API + UI)

**Files to change / create**
- **Change:** `src/books.js`
  - Add `update(db, id, patch)` (or full update).
  - Add `remove(db, id)`.
  - Ensure update returns 404 if missing.
- **Change:** `src/server.js`
  - Add routes:
    - `PATCH /api/books/:id` (or `PUT`) for edit
    - `DELETE /api/books/:id` for delete
  - Validate request body via KAN-30 helpers.
  - Enforce auth (KAN-34).
- **Change:** `public/app.js`, `public/index.html`
  - Add Edit/Delete buttons per row.
  - Provide edit flow (simple prompt-based or inline form).
  - Confirm delete.

**DB changes**
- None.

**Tests needed**
- Update with invalid fields → 400.
- Update missing id → 404.
- Delete missing id → 404.
- Delete existing id removes from list.

### KAN-37 — Automated tests

**Test approach (no external dependencies preferred)**
- Use Node’s built-in test runner (`node:test`) and `assert`.
- Start server on ephemeral port in tests.
- Use a temporary SQLite DB file (or in-memory if supported by `node:sqlite` here); alternatively, create a test DB file under `data/` and clean up.

**Files to change / create**
- **Change:** `package.json`
  - Add script: `"test": "node --test"` (and any flags needed for sqlite experimental).
- **Create:** `test/api.test.js`
  - Smoke tests for core endpoints (list/add/borrow/return/update/delete).
  - Include negative cases (malformed JSON, invalid transitions, unauthorized writes).
- **Create:** `test/books.test.js`
  - Unit-ish tests for `src/books.js` using a temp DB.
- **Change (optional):** `src/server.js`
  - Export server factory `createServer({ db })` to make tests clean; keep current `listen` behavior for production.

**DB changes**
- None, but ensure schema/seed can be applied to a test DB.

## Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---:|---:|---|
| API response shape changes break the current UI (especially for pagination) | Medium | High | Preserve backwards-compatible defaults; update UI in same milestone; add API tests. |
| Basic auth UX awkward in a simple vanilla JS UI | Medium | Medium | Keep it minimal (prompt + in-memory storage); document env vars; return actionable 401 responses. |
| SQLite query-building for search/sort introduces SQL injection risk if not parameterized | Low | High | Strict allowlists for sort fields/order; always bind search/filter values as parameters. |
| Path traversal fixes regress static serving for valid nested assets | Low | Medium | Add test cases for normal asset paths and `/` default; normalize and verify prefix. |
| State transition enforcement reveals existing “bad” data (borrowed with null borrower) | Medium | Medium | Add migration/cleanup step (optional) or handle null borrower gracefully when returning. |
| Test brittleness due to fixed port usage or shared DB file | Medium | Medium | Use ephemeral ports and temp DB files per test suite; ensure cleanup between tests. |

## Definition of done

- Code is implemented for all in-scope stories and linked to their Jira issues.
- Code reviewed (at least 1 reviewer) and feedback addressed.
- Automated tests added/updated and passing locally (`npm test` / `node --test`).
- Manual smoke test of UI flows: list/add/borrow/return/edit/delete/search/pagination.
- Docs updated where needed (README for auth env vars, new API query params).
- Deployed locally: `npm start` works from a clean checkout; `npm run db:reset` still works.
