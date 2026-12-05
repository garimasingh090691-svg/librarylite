VERDICT: CHANGES REQUESTED

---
phase: 06-code-review
epic: KAN-2
pr: 6
review_branch: sdlc/06-review-pr-6
inputs:
  - https://github.com/garimasingh090691-svg/librarylite/pull/6
  - docs/sdlc/02-requirements.md
  - docs/sdlc/04-design/
  - docs/sdlc/05-dev-notes/KAN-33.md
---

## Verdict
CHANGES REQUESTED

## Findings

| # | Severity | File:line | Finding | Suggested fix |
|---:|---|---|---|---|
| 1 | major | public/app.js:73 | `returnBook()` ignores non-2xx responses and network failures; UI can silently fail when return starts enforcing auth/state transitions. | Wrap in try/catch, check `res.ok`, and surface error via `alert('Could not return book: ' + await errorMessage(res))` before returning without refreshing list. |
| 2 | major | public/app.js:19 | `errorMessage()` does not consider LLD-style `{ code, message }` error shapes (only `error`/`message`). | Also check `body.code` and/or `res.statusText` to produce actionable client errors. |
| 3 | nit | public/app.js:12 | `showLoadError()` hard-codes `colSpan = 7`, which is brittle if columns change. | Derive from header column count or define a single constant (e.g., `const BOOKS_TABLE_COLS = 7`). |

## Acceptance criteria

Story: **KAN-33 / STORY-04 — UI renders book data safely**

| Criterion | Met? | Evidence |
|---|---|---|
| Book list renders using safe DOM APIs (no `innerHTML` templating) | Yes | `loadBooks()` now builds rows with `document.createElement` + `textContent` and uses `replaceChildren()` instead of `innerHTML`. |
| Borrower display is safe for malicious strings | Yes | Borrower is interpolated into a plain string that is assigned via `cell()` which uses `textContent`; no HTML parsing occurs. |
| Existing borrow/return buttons still work after rendering change | Partially | Borrow uses `addEventListener` and includes input validation + error handling; Return still lacks error handling, which can break the user flow on non-2xx responses. |

## Notes
- This change aligns with STORY-04 implementation checklist: replace `innerHTML` + inline `onclick`.
- No automated tests were added for the XSS regression; requirements suggest “small frontend rendering test (or API-level test…)” as follow-up coverage.
