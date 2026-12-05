---
phase: 07-testing
inputs:
  - docs/sdlc/02-requirements.md
  - docs/sdlc/04-design/hld.md
  - code on main
epic: KAN-2
---

# LibraryLite v2 — SDLC Phase 07: Test plan

## Scope

### In scope
Only stories whose **feature PRs are merged into `main`**.

- **KAN-33 (STORY-04)** — UI renders book data safely (stored XSS mitigation).

Additionally, per SDLC-07 instructions, we include **API tests for every endpoint in `docs/sdlc/04-design/hld.md`**. Where endpoints are not implemented on `main` yet, tests assert current behavior (typically `404`) and are marked as **contract gap** coverage.

### Out of scope
- Functionality for unmerged stories: **KAN-30..KAN-32, KAN-34..KAN-37** behavior validation (beyond contract-gap checks).
- Performance/load, accessibility, localization.

## Test types
- **E2E (browser)**: Validate catalog renders potentially malicious strings as literal text; basic borrow/return UI still works.
- **API (contract + smoke)**: Validate HLD endpoints exist and respond. Implemented endpoints are smoke-tested; unimplemented endpoints are validated as `404` (gap).

## Test environments
- Local dev server: `http://localhost:3000`
- Database: default SQLite `data/library.db` (seeded on first run). Tests attempt to be idempotent by creating unique books.

## Entry criteria
- `npm install`
- App running locally: `npm start` (listening on `http://localhost:3000`)

## Exit criteria
- 100% of tests tagged for in-scope story (**KAN-33**) are passing.
- Contract-gap tests are executed and results recorded (pass = expected `404` until implemented).

## Risks / assumptions
- Current `public/app.js` on `main` is expected to be XSS-safe (no `innerHTML`/inline `onclick`). If it regresses, KAN-33 E2E tests will fail.
- Contract in HLD differs from current implementation (notably error shape, pagination response, auth, additional endpoints). API tests document these gaps.

## Traceability

| TC-ID | Story | Scenario | Type |
|---|---|---|---|
| TC-01 | KAN-33 | Book list renders using safe DOM APIs | E2E |
| TC-02 | KAN-33 | Borrower display is safe (no JS execution) | E2E |
| TC-03 | KAN-33 | Borrow/Return buttons still work after rendering change | E2E |
| TC-04 | KAN-33 | GET /api/books (HLD: list) responds (smoke) | API |
| TC-05 | KAN-33 | POST /api/books (HLD: create) responds (smoke) | API |
| TC-06 | KAN-33 | POST /api/books/:id/borrow (HLD: borrow) responds (smoke) | API |
| TC-07 | KAN-33 | POST /api/books/:id/return (HLD: return) responds (smoke) | API |
| TC-08 | KAN-33 | GET /api/health exists per HLD (contract gap expected) | API |
| TC-09 | KAN-33 | GET /api/books/:id exists per HLD (contract gap expected) | API |
| TC-10 | KAN-33 | PUT /api/books/:id exists per HLD (contract gap expected) | API |
| TC-11 | KAN-33 | DELETE /api/books/:id exists per HLD (contract gap expected) | API |
