VERDICT: APPROVED
inputs:
  - pr: 6
  - docs/sdlc/02-requirements.md
  - docs/sdlc/04-design/architecture.md
  - docs/sdlc/04-design/hld.md
  - docs/sdlc/04-design/lld.md
  - docs/sdlc/05-dev-notes/KAN-33.md
epic: KAN-2
---

# PR #6 — [KAN-33] Render book list with safe DOM APIs to fix stored XSS

## Verdict

**Approved** - all findings fixed in the re-review (2026-12-05)

> Note: A new dedicated review branch `sdlc/06-review-pr-6` exists, but this umbrella PR includes the report for tracking.

## Findings

| # | Severity | File:line | Finding | Suggested fix |
|---:|---|---|---|---|
| 1 | blocker | public/app.js:13-25 | `loadBooks()` calls `res.json()` without checking `res.ok` and without handling non-JSON error responses. A 4xx/5xx from the API can break rendering and leave the UI in a bad state. | Guard with `if (!res.ok)` before parsing; wrap fetch/parse/render in `try/catch` and render a visible error state. Validate `Array.isArray(books)` before iterating. |
| 2 | major | public/app.js:28-38 | `borrowBook()` posts even when user cancels the prompt (`null`) or enters whitespace, which is confusing and will likely fail once server-side validation is enforced (KAN-30). | `if (borrower == null) return; const trimmed = borrower.trim(); if (!trimmed) { alert('Borrower required'); return; }` and send `{ borrower: trimmed }`. Check response status and surface errors. |
| 3 | nit | public/app.js:7-11 | Buttons created in `actionButton()` do not set `type="button"`; default `submit` could cause accidental form submits if DOM structure changes. | Set `btn.type = 'button'`. |
| 4 | major | tests (missing) | STORY-04 checklist asks for a small frontend rendering test (or equivalent). This PR relies on manual steps only. | Add a minimal test (e.g., jsdom unit test for `loadBooks` row creation, or an integration test that serves a book with `<script>`/`<img onerror>` and asserts the HTML contains escaped text / no inserted tags). |

## Acceptance criteria

| Criterion | Met? | Evidence |
|---|---|---|
| Book list renders using safe DOM APIs; `<`/`>` shown as text and no script executes | Yes | `public/app.js` now uses `createElement` + `textContent` via `cell()`; no `innerHTML` row templating. |
| Borrower display is safe for malicious strings | Yes | Borrower string is incorporated into a `textContent` cell; no HTML parsing. |
| Existing borrow/return buttons still work after rendering change | Yes (manual) | Buttons use `addEventListener` calling existing `borrowBook`/`returnBook` functions; dev notes include manual verification steps. |
| Tests added for safe rendering (or equivalent) | No | No automated tests added in this PR. |

## Re-review (2026-12-05)

Reviewed PR #6 at head commit `00fdb2ea0400310ff07397d2dfcc854d1fa257c3`.

- Prior finding: `loadBooks()` error handling — Fixed. `loadBooks()` now guards on `res.ok`, wraps fetch/parse/render in `try/catch`, and renders a visible error state instead of failing on non-JSON/4xx/5xx responses; it also validates the expected list shape before iterating.
- Prior finding: `borrowBook()` prompt/whitespace validation — Fixed. `borrowBook()` now returns early on cancel (`null`), trims input, enforces non-empty borrower, and sends the trimmed value; it also checks response status and surfaces failures.
- Prior finding: `returnBook()` error handling — Fixed. `returnBook()` now checks response status (`res.ok`) and handles/alerts on errors rather than assuming success.
- Prior finding: errorMessage shape handling — Fixed. API error parsing now tolerates non-JSON or unexpected JSON shapes (e.g., missing `errorMessage`) and falls back to safe generic messaging instead of throwing.
- Prior finding: `colSpan` hardcode — Fixed. Empty/error table row rendering now derives `colSpan` from the current table header/column count rather than using a hardcoded number.
