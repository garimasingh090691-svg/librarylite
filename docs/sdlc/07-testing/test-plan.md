---
phase: 07-testing
inputs:
  - docs/sdlc/02-requirements.md
  - docs/sdlc/04-design/hld.md
epic: KAN-2
---

# LibraryLite — SDLC Phase 07: Test Plan

## Scope

### In scope (merged stories on `main`)
Only stories whose feature PRs are merged into `main` are covered.

Based on the current `main` implementation, covered capabilities are:
- **Catalog list**: `GET /api/books` and basic UI rendering of the books table.
- **Create book**: `POST /api/books` via UI form and API.
- **Borrow/Return**: `POST /api/books/:id/borrow`, `POST /api/books/:id/return` via UI and API.
- **Static assets**: `GET /`, `GET /styles.css`.

### Out of scope (not yet implemented on `main`)
These are present in requirements/HLD but not implemented on `main`, so they are **not tested** in this phase:
- `GET /api/health`
- `GET /api/books/:id`
- `PUT /api/books/:id`
- `DELETE /api/books/:id`
- Auth (Basic) for staff-only endpoints
- Search/filter/sort/pagination response shape per HLD
- Validation/error model per HLD (`{ error: { code, message, details? } }`)
- XSS-safe DOM rendering changes

## Test types
- **API integration tests** (Playwright request): validate API behaviors for list/create/borrow/return and static serving.
- **UI E2E tests** (Playwright browser): validate key user journeys (list renders, add book, borrow/return).

## Test environment
- **Local**: Node.js server running at `http://localhost:3000`.
- **Database**: assumes a clean-ish local SQLite DB (or seeded) using existing project scripts.

### Environment variables
None required for current `main` implementation.

## Entry criteria
- `npm install` completed.
- App server running: `npm start` (default port 3000).
- (Recommended) DB reset before test run: `npm run db:reset`.

## Exit criteria
- All tests in this suite pass (`npx playwright test`).
- Any failures are analyzed and logged with:
  - failing TC-ID
  - error message / stack trace
  - reproduction steps

## Traceability

> Note: TC IDs map 1:1 with scenarios below. Scenarios are derived from acceptance criteria in `docs/sdlc/02-requirements.md` **only where the behavior exists on `main`**.

| TC-ID | Story | Scenario | Type |
|---|---|---|---|
| TC-01 | KAN-30 (STORY-01) | Create book succeeds with valid payload | API |
| TC-02 | KAN-31 (STORY-02) | Borrowing an available book sets status and borrower | API |
| TC-03 | KAN-31 (STORY-02) | Returning a borrowed book clears borrower and sets available | API |
| TC-04 | KAN-32 (STORY-03) | Serving a known public asset works | API |
| TC-05 | KAN-32 (STORY-03) | Requests resolve only within the public directory (`/index.html`) | API |
| TC-06 | KAN-31 (STORY-02) | Existing borrow/return buttons still work via UI | E2E |
| TC-07 | KAN-30 (STORY-01) | Add form can create a book and list updates | E2E |

## Execution command
```bash
npx playwright test
```
