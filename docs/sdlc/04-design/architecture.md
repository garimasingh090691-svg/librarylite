---
phase: 04-design
inputs:
  - docs/sdlc/02-requirements.md
  - docs/sdlc/03-implementation-plan.md
epic: KAN-2
confluence: https://epam-team-osamc77r.atlassian.net/wiki/spaces/Codemie/pages/1048577/LibraryLite+v2+Architecture+SDLC-04
---

Confluence: https://epam-team-osamc77r.atlassian.net/wiki/spaces/Codemie/pages/1048577/LibraryLite+v2+Architecture+SDLC-04

# LibraryLite v2 — Architecture

## Goals (KAN-2)
- Keep **zero-dependency** stack: Node.js `http`, built-in `node:sqlite`, plain HTML/CSS/JS.
- Address security and data integrity gaps (validation, auth, XSS, safe static file serving).
- Add catalog manageability (search/filter/sort/pagination, edit/delete).
- Improve engineering safety with automated tests.

## Non-goals
- Fine-grained RBAC beyond “staff vs non-staff”. (KAN-34 is *basic auth* only.)
- Full lending history/audit trail.

## Technology decisions

### TD-01: Zero-dependency server
**Decision:** Continue using Node.js built-in `http` server (no Express).

**Rationale:**
- Existing codebase already uses `http` and simple routing.
- Keeps deployment and learning surface minimal.

**Impacted stories:** KAN-30..KAN-37 (all).

### TD-02: Database = SQLite via `node:sqlite` (DatabaseSync)
**Decision:** Keep SQLite and current sync access.

**Rationale:**
- Existing code uses `DatabaseSync`.
- Workload is small; sync is acceptable for local/community library use.

**Impacted stories:** KAN-30, KAN-31, KAN-35, KAN-36.

### TD-03: Auth = HTTP Basic (staff)
**Decision:** Implement staff-only operations using **HTTP Basic**.

**Rationale:**
- Small app; simplest no-dependency mechanism.
- Operates over localhost / trusted network in this project context.

**Notes:**
- Credentials read from env: `STAFF_USER`, `STAFF_PASS`.
- If unset, server will reject staff actions with 503 `AUTH_NOT_CONFIGURED` to prevent accidental “open” mode.

**Impacted stories:** KAN-34, and any endpoint marked “staff-only” in HLD.

### TD-04: XSS mitigation = safe DOM APIs
**Decision:** Replace HTML string templating (`innerHTML`) with DOM creation APIs (`document.createElement`, `textContent`).

**Rationale:**
- Fully eliminates stored XSS for table rendering.
- No dependency on template engines or sanitizers.

**Impacted stories:** KAN-33.

### TD-05: Static file serving = path normalization allowlist
**Decision:** Static server only serves files under `public/` and only with an allowlisted extension.

**Rationale:**
- Mitigates path traversal (GAP-12).

**Impacted stories:** KAN-32.

### TD-06: Tests = built-in `node:test`
**Decision:** Use Node’s built-in test runner (`node:test`) and `assert`.

**Rationale:**
- No external dependencies.

**Impacted stories:** KAN-37.

## Component diagram
```mermaid
flowchart LR
  Browser[Browser\n(plain HTML/CSS/JS)] -->|HTTP| Server[Node.js HTTP server\n(src/server.js)]
  Server -->|SQL| DB[(SQLite\nnode:sqlite)]
  Server -->|Serve| Static[Static assets\n(public/*)]

  subgraph ServerModules[Server modules]
    Router[Router + handlers]
    Auth[Basic auth middleware]
    Validation[Validation + error mapping]
    Books[Books service\n(src/books.js)]
  end

  Server --- ServerModules
  Books --> DB
```

## Context diagram
```mermaid
flowchart TB
  Staff[Staff user] --> UI[LibraryLite UI]
  Visitor[Visitor] --> UI
  UI --> API[LibraryLite API\nNode.js]
  API --> SQLite[(SQLite DB)]

  Staff -. staff-only .-> API
  Visitor -. read-only .-> API
```

## Request/response cross-cutting concerns

### Error model (KAN-30)
All API error responses use:
```json
{
  "error": {
    "code": "STRING_CODE",
    "message": "Human-readable",
    "details": { "optional": true }
  }
}
```

### CORS/CSRF stance
- App is same-origin (served by same Node server).
- CSRF protection is *not* added in this phase (explicitly a GAP but not in ENH list for v2 scope); mitigated partly by staff auth and same-origin UI. (No new dependency.)

### Input limits (KAN-30)
- Request body limited (e.g., 64KB). Requests larger than limit return 413 `PAYLOAD_TOO_LARGE`.
- Malformed JSON returns 400 `INVALID_JSON`.

## Mapping: stories → architectural touchpoints
- **KAN-30**: Validation + error model + body parser safeguards.
- **KAN-31**: Lending state machine and existence checks.
- **KAN-32**: Static server hardening.
- **KAN-33**: UI DOM-safe rendering.
- **KAN-34**: Basic auth for staff-only endpoints.
- **KAN-35**: Query capabilities in list endpoint + UI controls.
- **KAN-36**: Update/delete endpoints + UI actions.
- **KAN-37**: Node test runner + API smoke tests.
