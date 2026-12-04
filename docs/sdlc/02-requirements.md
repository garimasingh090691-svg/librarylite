---
phase: 02-requirements
inputs:
  - docs/sdlc/01-gap-analysis.md
epic: KAN-2
---

# LibraryLite — SDLC Phase 02: Requirements

## Story summary

| Story ID | Title | ENH | Points | Priority | Jira |
|---|---|---|---:|---|---|
| STORY-01 | As a librarian, I want server-side validation and consistent API errors so that invalid requests don’t corrupt the catalog and clients get clear feedback | ENH-01 | 5 | High | KAN-30 |
| STORY-02 | As a librarian, I want borrowing/returning to enforce valid state transitions so that lending status stays accurate and borrowers aren’t overwritten | ENH-02 | 3 | High | KAN-31 |
| STORY-03 | As a system administrator, I want static file serving to be path-safe so that files outside the public directory cannot be accessed | ENH-03 | 2 | High | KAN-32 |
| STORY-04 | As a library user, I want the UI to render book data safely so that malicious book or borrower text cannot run scripts in my browser | ENH-04 | 3 | High | KAN-33 |
| STORY-05 | As a librarian, I want staff authentication for write actions so that only authorized staff can add, edit, delete, borrow, or return books | ENH-05 | 8 | High | KAN-34 |
| STORY-06 | As a librarian, I want to search, filter, sort, and paginate the catalog so that I can quickly find items as the library grows | ENH-06 | 5 | Medium | KAN-35 |
| STORY-07 | As a librarian, I want to edit and delete books so that I can correct mistakes and remove duplicates from the catalog | ENH-07 | 5 | Medium | KAN-36 |
| STORY-08 | As a developer, I want automated tests for key catalog and lending behaviors so that regressions are caught early and changes can be delivered safely | ENH-08 | 5 | Medium | KAN-37 |

## Stories

### STORY-01 — As a librarian, I want server-side validation and consistent API errors so that invalid requests don’t corrupt the catalog and clients get clear feedback

**Jira:** KAN-30

**Traces to:** ENH-01; closes GAP-01, GAP-02, GAP-03, GAP-09

**Priority:** High  
**Story points:** 5

**Description**
Implement a minimal, consistent API contract for input validation and error reporting across create/borrow/return flows.

**Acceptance criteria (Gherkin)**

Scenario: Create book succeeds with valid payload
- Given the API is running
- When I POST to `/api/books` with `{ "title": "Dune", "author": "Frank Herbert", "isbn": "9780441172719", "year": 1965 }`
- Then the response status is 201
- And the response body contains the created book with a numeric `id`

Scenario: Create book rejects invalid year (negative case)
- Given the API is running
- When I POST to `/api/books` with `{ "title": "X", "author": "Y", "isbn": "123", "year": "not-a-number" }`
- Then the response status is 400
- And the response body contains `{ "error": "ValidationError" }`

Scenario: Borrow rejects empty borrower (negative case)
- Given the API is running
- And there is an existing available book with id 1
- When I POST to `/api/books/1/borrow` with `{ "borrower": "" }`
- Then the response status is 400
- And the response body contains `{ "error": "ValidationError" }`

Scenario: Malformed JSON returns 400 (negative case)
- Given the API is running
- When I POST to `/api/books` with an invalid JSON body
- Then the response status is 400
- And the response body contains `{ "error": "BadRequest" }`

**Implementation checklist (in-story, not separate issues)**
- [ ] Backend: add request body size limit and JSON parse error handling in `readBody`
- [ ] Backend: add shared validation helpers (book payload + borrower)
- [ ] Backend: standardize error responses and status codes (400/404/409) across endpoints
- [ ] Database: (optional) tighten schema constraints if feasible without migration complexity
- [ ] Frontend: surface validation errors to user (e.g., alert) where applicable
- [ ] Tests: add coverage for validation and error response shapes

---

### STORY-02 — As a librarian, I want borrowing/returning to enforce valid state transitions so that lending status stays accurate and borrowers aren’t overwritten

**Jira:** KAN-31

**Traces to:** ENH-02; closes GAP-02, GAP-03

**Priority:** High  
**Story points:** 3

**Acceptance criteria (Gherkin)**

Scenario: Borrowing an available book sets status and borrower
- Given there is an available book with id 1
- When I POST to `/api/books/1/borrow` with `{ "borrower": "Alex" }`
- Then the response status is 200
- And the response body has `status` = "borrowed"
- And the response body has `borrower` = "Alex"

Scenario: Borrowing a borrowed book is rejected (negative case)
- Given there is a borrowed book with id 1
- When I POST to `/api/books/1/borrow` with `{ "borrower": "Sam" }`
- Then the response status is 409
- And the response body contains `{ "error": "Conflict" }`

Scenario: Returning a borrowed book clears borrower and sets available
- Given there is a borrowed book with id 1
- When I POST to `/api/books/1/return`
- Then the response status is 200
- And the response body has `status` = "available"
- And the response body has `borrower` = null

Scenario: Returning an available book is rejected (negative case)
- Given there is an available book with id 1
- When I POST to `/api/books/1/return`
- Then the response status is 409
- And the response body contains `{ "error": "Conflict" }`

**Implementation checklist (in-story, not separate issues)**
- [ ] Backend: add existence checks (404) for borrow/return
- [ ] Backend: enforce allowed transitions in `src/books.js` (available→borrowed, borrowed→available)
- [ ] Database: ensure borrower cleared on return and not overwritten incorrectly
- [ ] Frontend: display conflict errors to user (e.g., alert and refresh list)
- [ ] Tests: add unit tests around borrow/return transition rules

---

### STORY-03 — As a system administrator, I want static file serving to be path-safe so that files outside the public directory cannot be accessed

**Jira:** KAN-32

**Traces to:** ENH-03; closes GAP-12

**Priority:** High  
**Story points:** 2

**Acceptance criteria (Gherkin)**

Scenario: Serving a known public asset works
- Given the server is running
- When I GET `/styles.css`
- Then the response status is 200
- And the response content-type is `text/css`

Scenario: Path traversal attempt is blocked (negative case)
- Given the server is running
- When I GET `/../db/schema.sql`
- Then the response status is 404

Scenario: Requests resolve only within the public directory
- Given the server is running
- When I GET `/index.html`
- Then the response status is 200

**Implementation checklist (in-story, not separate issues)**
- [ ] Backend: normalize and resolve requested paths, verify resolved path starts with `PUBLIC_DIR`
- [ ] Backend: ensure directories are not served and unknown extensions return safe content-type
- [ ] Frontend: N/A
- [ ] Database: N/A
- [ ] Tests: add a regression test for traversal attempts

---

### STORY-04 — As a library user, I want the UI to render book data safely so that malicious book or borrower text cannot run scripts in my browser

**Jira:** KAN-33

**Traces to:** ENH-04; closes GAP-07

**Priority:** High  
**Story points:** 3

**Acceptance criteria (Gherkin)**

Scenario: Book list renders using safe DOM APIs
- Given the UI displays the book list
- When a book title contains characters like `<` and `>`
- Then the UI shows the characters as text
- And no script executes

Scenario: Borrower display is safe (negative case)
- Given a borrowed book has borrower value `<img src=x onerror=alert(1)>`
- When the books table is rendered
- Then the page does not execute arbitrary JavaScript

Scenario: Existing borrow/return buttons still work after rendering change
- Given the UI is loaded
- When I click Borrow on an available book and enter a borrower name
- Then the status updates to borrowed after refresh

**Implementation checklist (in-story, not separate issues)**
- [ ] Frontend: replace `innerHTML` row templating with `document.createElement` + `textContent`
- [ ] Frontend: attach event handlers without inline `onclick`
- [ ] Backend: no change required
- [ ] Database: no change required
- [ ] Tests: add a small frontend rendering test (or API-level test asserting stored strings remain literal)

---

### STORY-05 — As a librarian, I want staff authentication for write actions so that only authorized staff can add, edit, delete, borrow, or return books

**Jira:** KAN-34

**Traces to:** ENH-05; closes GAP-06

**Priority:** High  
**Story points:** 8

**Assumptions**
- “Basic authentication” means HTTP Basic Auth with credentials stored in environment variables.

**Acceptance criteria (Gherkin)**

Scenario: Read-only access remains public
- Given the server is running
- When I GET `/api/books`
- Then the response status is 200

Scenario: Write endpoints require authentication (negative case)
- Given the server is running
- When I POST to `/api/books` without an Authorization header
- Then the response status is 401
- And the response includes a `WWW-Authenticate` header

Scenario: Authenticated staff can create a book
- Given the server is running
- When I POST to `/api/books` with valid Basic Auth
- Then the response status is 201

Scenario: Invalid credentials are rejected (negative case)
- Given the server is running
- When I POST to `/api/books` with invalid Basic Auth credentials
- Then the response status is 401

**Implementation checklist (in-story, not separate issues)**
- [ ] Backend: add Basic Auth middleware for POST endpoints (and future edit/delete)
- [ ] Backend: read `STAFF_USER`/`STAFF_PASS` from environment
- [ ] Frontend: prompt for credentials on write actions or add a simple “staff login” modal and store in-memory
- [ ] Database: N/A
- [ ] Tests: add API tests verifying 401/WWW-Authenticate and success with correct credentials

---

### STORY-06 — As a librarian, I want to search, filter, sort, and paginate the catalog so that I can quickly find items as the library grows

**Jira:** KAN-35

**Traces to:** ENH-06; closes GAP-05

**Priority:** Medium  
**Story points:** 5

**Acceptance criteria (Gherkin)**

Scenario: API supports pagination
- Given there are more than 10 books
- When I GET `/api/books?limit=10&offset=0`
- Then the response status is 200
- And the response body contains at most 10 books

Scenario: API supports text search across title/author/isbn
- Given there is a book with title "Clean Code"
- When I GET `/api/books?q=clean`
- Then the response includes that book

Scenario: API supports filtering by status
- Given there are available and borrowed books
- When I GET `/api/books?status=borrowed`
- Then every returned book has `status` = "borrowed"

Scenario: Invalid query parameters are rejected (negative case)
- Given the API is running
- When I GET `/api/books?limit=not-a-number`
- Then the response status is 400

**Implementation checklist (in-story, not separate issues)**
- [ ] Backend: extend `/api/books` to accept `q`, `status`, `sort`, `order`, `limit`, `offset`
- [ ] Backend: parameterize SQL queries to avoid injection
- [ ] Frontend: add search box + status filter + sortable headers + basic pagination controls
- [ ] Database: add indexes if needed (e.g., on `status`, `title`, `author`, `isbn`)
- [ ] Tests: add API tests for query parameter behavior

---

### STORY-07 — As a librarian, I want to edit and delete books so that I can correct mistakes and remove duplicates from the catalog

**Jira:** KAN-36

**Traces to:** ENH-07; closes GAP-04

**Priority:** Medium  
**Story points:** 5

**Acceptance criteria (Gherkin)**

Scenario: Edit an existing book
- Given there is a book with id 1
- When I PUT `/api/books/1` with `{ "title": "New Title" }`
- Then the response status is 200
- And the response body has `title` = "New Title"

Scenario: Delete an existing book
- Given there is a book with id 1
- When I DELETE `/api/books/1`
- Then the response status is 204

Scenario: Editing a non-existent book returns 404 (negative case)
- Given there is no book with id 9999
- When I PUT `/api/books/9999` with `{ "title": "X" }`
- Then the response status is 404

Scenario: Deleting a borrowed book is rejected (negative case)
- Given there is a borrowed book with id 1
- When I DELETE `/api/books/1`
- Then the response status is 409

**Implementation checklist (in-story, not separate issues)**
- [ ] Backend: add `PUT /api/books/:id` and `DELETE /api/books/:id`
- [ ] Backend: validation on editable fields and 404/409 behaviors
- [ ] Frontend: add Edit and Delete actions in table
- [ ] Database: ensure delete is constrained (reject if borrowed) via application logic
- [ ] Tests: add API tests for update/delete

---

### STORY-08 — As a developer, I want automated tests for key catalog and lending behaviors so that regressions are caught early and changes can be delivered safely

**Jira:** KAN-37

**Traces to:** ENH-08; closes GAP-10

**Priority:** Medium  
**Story points:** 5

**Acceptance criteria (Gherkin)**

Scenario: Test suite can be run locally
- Given I have installed dependencies
- When I run `npm test`
- Then the test command exits with status 0

Scenario: API smoke tests validate core flows
- Given the API is running in a test environment
- When the test suite runs
- Then it verifies list/add/borrow/return (and new endpoints as added) behaviors

Scenario: Failing behavior is caught (negative case)
- Given a regression that allows borrowing an already borrowed book
- When the test suite runs
- Then at least one test fails

**Implementation checklist (in-story, not separate issues)**
- [ ] Backend: add test harness to start server on random port for integration tests
- [ ] Backend: add unit tests for `src/books.js`
- [ ] Database: use temporary sqlite db file per test run
- [ ] Frontend: N/A
- [ ] Tests: add `npm test` script and CI-friendly output

## Open questions

1. For ENH-05 authentication, should the UI implement an explicit login flow, or is browser Basic Auth prompt acceptable for this phase?
2. For ENH-06 pagination, should the API also return total count/metadata (e.g., `{ items, total, limit, offset }`) or keep it as a plain array?
3. For ENH-07 delete behavior, should borrowed books be soft-deleted (hidden) or hard-rejected as specified?