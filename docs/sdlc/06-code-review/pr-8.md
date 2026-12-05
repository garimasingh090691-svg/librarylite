VERDICT: CHANGES REQUESTED

---
phase: 06-code-review
epic: KAN-2
pr: 8
review_branch: sdlc/06-review-pr-8
inputs:
  - https://github.com/garimasingh090691-svg/librarylite/pull/8
  - docs/sdlc/02-requirements.md
  - docs/sdlc/04-design/
  - docs/sdlc/05-dev-notes/<missing>
---

## Verdict
CHANGES REQUESTED

## Findings

| # | Severity | File:line | Finding | Suggested fix |
|---:|---|---|---|---|
| 1 | blocker | (PR-wide) | Missing required dev-notes file under `docs/sdlc/05-dev-notes/<story-key>.md` for this PR. | Add an appropriate dev-notes file (story key per scope, e.g., KAN-37 if this is for automated tests story) documenting approach, how to run, and deviations. |
| 2 | major | playwright.config.js:1-17 | `trace: 'on-first-retry'` but `retries: 0` means traces are never produced. | Either set `retries: 1` (at least in CI) or change to `trace: 'retain-on-failure'`. |
| 3 | major | tests/** | Tests assume server is already running on `http://localhost:3000` and a clean DB; no managed setup/teardown → flakiness. | Use Playwright `webServer` to start/stop the app for tests and add a `globalSetup` to reset DB (`npm run db:reset`) or otherwise isolate test data. |
| 4 | major | docs/sdlc/07-testing/test-plan.md:1-73 | Test plan/runbook does not mention Playwright browser installation step. | Document `npx playwright install` (or `--with-deps`) as an explicit prerequisite. |
| 5 | nit | package.json | `test` and `test:e2e` scripts are identical. | Differentiate scopes (`playwright test tests/e2e`) or remove redundant script. |

## Acceptance criteria

This PR is SDLC-07 testing artifacts. It is **not** a `feature/*` story PR, so requirements acceptance criteria are not strictly applicable; however, it should support STORY-08 (KAN-37) intent (“automated tests for key behaviors”).

| Criterion (from STORY-08 / KAN-37) | Met? | Evidence |
|---|---|---|
| Test suite can be run locally via `npm test` | Partially | Adds `npm test` mapped to `playwright test`, but run currently requires a separately started server and Playwright browser install step is undocumented. |
| API smoke tests validate list/add/borrow/return | Partially | API specs exist under `tests/api/*`, but rely on shared DB state and server pre-start. |
| Failing behavior is caught (negative coverage) | No | No negative tests (e.g., borrow already borrowed returns 409) present. |

## Notes
- Several scenarios in `docs/sdlc/07-testing/features/*.feature` refer to behaviors that are not yet implemented on `main` (e.g., validation/error shapes). That’s fine if explicitly marked as out-of-scope, but the test plan should be consistent and traceability should indicate “not implemented yet / deferred”.
