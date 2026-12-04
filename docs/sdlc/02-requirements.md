---
epic: KAN-2
title: "SDLC-02 Requirements"
inputs:
  - docs/sdlc/01-gap-analysis.md
---

# SDLC-02 Requirements

## Story summary

| Story ID | Title | ENH | Points | Priority |
|---|---|---:|---:|---|
| STORY-01 | As a staff member, I want API requests validated and to receive consistent errors so that I can correct issues quickly | ENH-01 | 3 | P1 |
| STORY-02 | As a staff member, I want lending operations to enforce valid state transitions so that inventory status stays accurate | ENH-02 | 3 | P1 |
| STORY-03 | As a system administrator, I want static file serving to be restricted to approved public assets so that sensitive files cannot be accessed | ENH-03 | 2 | P0 |
| STORY-04 | As a patron, I want book data rendered safely in the browser so that malicious input cannot execute scripts | ENH-04 | 3 | P0 |
| STORY-05 | As a librarian, I want staff-only actions protected by authentication so that only authorized users can change the catalog | ENH-05 | 5 | P0 |
| STORY-06 | As a patron, I want to search, filter, sort, and paginate the catalog so that I can find books efficiently | ENH-06 | 5 | P1 |
| STORY-07 | As a librarian, I want to edit and delete books so that the catalog remains accurate and up-to-date | ENH-07 | 5 | P1 |
| STORY-08 | As a developer, I want automated tests for core book workflows so that regressions are caught early | ENH-08 | 5 | P1 |

## Stories

### STORY-01 — API validation and consistent error responses

**Summary:** As a staff member, I want API requests validated and to receive consistent errors so that I can correct issues quickly.

**Traces to:** ENH-01 (closes GAP-01)

**Priority:** P1  
**Story points:** 3

**Acceptance criteria (Gherkin):**

Scenario: Create book succeeds with valid payload
- Given the API is running
- When I POST to "/api/books" with JSON {"title":"T","author":"A","isbn":"123","year":2020}
- Then the response status should be 201
- And the response body should include an "id"

Scenario: Create book returns 400 for missing required fields
- Given the API is running
- When I POST to "/api/books" with JSON {"title":"T"}
- Then the response status should be 400
- And the response body should be JSON with fields "error" and "details"

Scenario: Borrow returns 400 for invalid borrower
- Given a book exists with status "available"
- When I POST to "/api/books/{id}/borrow" with JSON {"borrower":""}
- Then the response status should be 400
- And the response body should be JSON with fields "error" and "details"

Scenario: Unknown route returns consistent 404
- Given the API is running
- When I request GET "/api/does-not-exist"
- Then the response status should be 404
- And the response body should be JSON with field "error"

**Sub-tasks:**
- Backend: implement request validation, JSON parse error handling, and consistent error envelope
- Frontend: display API validation errors on add/borrow flows
- Database: add any needed constraints/indexes to support validation rules (if applicable)
- Tests: add API tests for 400/404/409 behavior and error schema

---

### STORY-02 — Enforce lending state transitions and existence checks

**Summary:** As a staff member, I want lending operations to enforce valid state transitions so that inventory status stays accurate.

**Traces to:** ENH-02 (closes GAP-02)

**Priority:** P1  
**Story points:** 3

**Acceptance criteria (Gherkin):**

Scenario: Borrow available book transitions to borrowed
- Given a book exists with status "available"
- When I POST to "/api/books/{id}/borrow" with JSON {"borrower":"Sam"}
- Then the response status should be 200
- And the returned book should have status "borrowed" and borrower "Sam"

Scenario: Return borrowed book transitions to available
- Given a book exists with status "borrowed" and a non-empty borrower
- When I POST to "/api/books/{id}/return"
- Then the response status should be 200
- And the returned book should have status "available" and borrower null

Scenario: Borrowing an already borrowed book fails
- Given a book exists with status "borrowed"
- When I POST to "/api/books/{id}/borrow" with JSON {"borrower":"Sam"}
- Then the response status should be 409
- And the response body should include an "error" explaining the conflict

Scenario: Return of non-existent book fails
- Given no book exists with id {id}
- When I POST to "/api/books/{id}/return"
- Then the response status should be 404
- And the response body should include an "error"

**Sub-tasks:**
- Backend: enforce existence checks and state-machine rules in borrow/return handlers
- Frontend: show conflict/not-found messages and keep UI in sync
- Database: (optional) add CHECK constraint for status domain and indexes for lookups
- Tests: add unit tests for state transitions and API tests for 404/409 cases

---

### STORY-03 — Secure static file serving

**Summary:** As a system administrator, I want static file serving to be restricted to approved public assets so that sensitive files cannot be accessed.

**Traces to:** ENH-03 (closes GAP-03)

**Priority:** P0  
**Story points:** 2

**Acceptance criteria (Gherkin):**

Scenario: Requesting an existing public asset succeeds
- Given the server is running
- When I request GET "/styles.css"
- Then the response status should be 200
- And the response Content-Type should be "text/css"

Scenario: Path traversal attempt is blocked (negative)
- Given the server is running
- When I request GET "/../src/server.js"
- Then the response status should be 404
- And the response body should not contain source code

Scenario: Non-existent asset returns 404
- Given the server is running
- When I request GET "/nope.txt"
- Then the response status should be 404

**Sub-tasks:**
- Backend: normalize and validate requested path stays within PUBLIC_DIR; deny dot-dot and absolute paths
- Frontend: N/A (no UI change)
- Database: N/A
- Tests: add integration tests for static serving and traversal protection

---

### STORY-04 — Prevent stored XSS in book rendering

**Summary:** As a patron, I want book data rendered safely in the browser so that malicious input cannot execute scripts.

**Traces to:** ENH-04 (closes GAP-04)

**Priority:** P0  
**Story points:** 3

**Acceptance criteria (Gherkin):**

Scenario: Book list renders titles as text, not HTML
- Given a book exists with title "<b>Hi</b>"
- When I load the books page
- Then the title should appear literally as "<b>Hi</b>" or as plain text
- And no HTML should be interpreted in the table

Scenario: Script payload is not executed (negative)
- Given a book exists with title "<img src=x onerror=alert(1)>"
- When I load the books page
- Then no JavaScript alert or script execution should occur

Scenario: Borrow/return buttons still function after safe rendering
- Given at least one book exists
- When I click Borrow or Return for a book
- Then the corresponding API call should be made
- And the UI should refresh to reflect the new status

**Sub-tasks:**
- Backend: (optional) add output encoding guidance in API docs; ensure API returns raw strings
- Frontend: replace string-templated innerHTML row rendering with DOM APIs or escaping
- Database: N/A
- Tests: add a UI test or DOM unit test to ensure unsafe HTML is not injected

---

### STORY-05 — Authentication and authorization for staff actions

**Summary:** As a librarian, I want staff-only actions protected by authentication so that only authorized users can change the catalog.

**Traces to:** ENH-05 (closes GAP-05)

**Priority:** P0  
**Story points:** 5

**Acceptance criteria (Gherkin):**

Scenario: Unauthenticated user can view catalog
- Given the API is running
- When I GET "/api/books" without credentials
- Then the response status should be 200

Scenario: Unauthenticated user cannot add a book (negative)
- Given the API is running
- When I POST to "/api/books" without credentials
- Then the response status should be 401

Scenario: Authenticated staff can add a book
- Given valid staff credentials
- When I POST to "/api/books" with those credentials and a valid payload
- Then the response status should be 201

Scenario: Authenticated staff can borrow and return
- Given valid staff credentials and an existing book
- When I POST to "/api/books/{id}/borrow" with those credentials
- Then the response status should be 200
- When I POST to "/api/books/{id}/return" with those credentials
- Then the response status should be 200

**Sub-tasks:**
- Backend: implement auth (e.g., basic auth or token), middleware checks, and 401/403 responses
- Frontend: add login/credential handling for staff operations
- Database: store staff users/hashed secrets if needed; migration for users table
- Tests: add auth coverage for protected endpoints and unprotected read endpoints

---

### STORY-06 — Catalog search/filter/sort and pagination

**Summary:** As a patron, I want to search, filter, sort, and paginate the catalog so that I can find books efficiently.

**Traces to:** ENH-06 (closes GAP-06)

**Priority:** P1  
**Story points:** 5

**Acceptance criteria (Gherkin):**

Scenario: Search by title/author returns matching results
- Given multiple books exist
- When I GET "/api/books?q=pragmatic"
- Then the response status should be 200
- And the response should include only books whose title or author contains "pragmatic" (case-insensitive)

Scenario: Sort by year descending
- Given multiple books exist with different years
- When I GET "/api/books?sort=year&order=desc"
- Then the response status should be 200
- And the results should be ordered by year descending

Scenario: Pagination returns stable pages
- Given more than 10 books exist
- When I GET "/api/books?limit=10&offset=0"
- Then the response should contain at most 10 books
- When I GET "/api/books?limit=10&offset=10"
- Then the response should contain the next page of books

Scenario: Invalid pagination parameters return 400 (negative)
- Given the API is running
- When I GET "/api/books?limit=-1&offset=abc"
- Then the response status should be 400
- And the response body should include an "error" and "details"

**Sub-tasks:**
- Backend: extend GET /api/books to accept query params and build safe SQL
- Frontend: add search box, filters, sort controls, and paging UI
- Database: add indexes (e.g., title, author, year) to support queries
- Tests: add API tests for query behavior, ordering, and validation

---

### STORY-07 — Edit and delete book capabilities

**Summary:** As a librarian, I want to edit and delete books so that the catalog remains accurate and up-to-date.

**Traces to:** ENH-07 (closes GAP-07)

**Priority:** P1  
**Story points:** 5

**Acceptance criteria (Gherkin):**

Scenario: Edit a book updates fields
- Given a book exists
- When I PUT "/api/books/{id}" with JSON {"title":"New","author":"A","isbn":"123","year":2021}
- Then the response status should be 200
- And the returned book should include the updated fields

Scenario: Delete an available book removes it
- Given a book exists with status "available"
- When I DELETE "/api/books/{id}"
- Then the response status should be 204
- And subsequent GET "/api/books" should not include that book

Scenario: Delete a borrowed book is rejected (negative)
- Given a book exists with status "borrowed"
- When I DELETE "/api/books/{id}"
- Then the response status should be 409
- And the response body should include an "error"

Scenario: Editing a non-existent book returns 404 (negative)
- Given no book exists with id {id}
- When I PUT "/api/books/{id}" with a valid payload
- Then the response status should be 404

**Sub-tasks:**
- Backend: add PUT /api/books/:id and DELETE /api/books/:id with rules
- Frontend: add edit/delete controls and confirmation flow
- Database: ensure constraints and any needed columns are present
- Tests: add API tests for CRUD, including 404/409 cases

---

### STORY-08 — Automated tests for core workflows

**Summary:** As a developer, I want automated tests for core book workflows so that regressions are caught early.

**Traces to:** ENH-08 (closes GAP-08)

**Priority:** P1  
**Story points:** 5

**Acceptance criteria (Gherkin):**

Scenario: Automated test suite runs in CI/local
- Given I run the test command
- When the test suite executes
- Then it should exit with status 0

Scenario: Books API smoke tests validate critical endpoints
- Given the API is running in test mode
- When tests call GET /api/books and POST /api/books with valid payloads
- Then responses should match expected status codes and schemas

Scenario: Borrow/return regression test
- Given a created book
- When tests borrow it and then return it
- Then the final state should be "available"

Scenario: Test suite fails on validation regression (negative)
- Given an invalid payload is submitted
- When tests POST /api/books with missing title
- Then the API should return 400

**Sub-tasks:**
- Backend: expose test-friendly app/server entry (or start/stop hooks)
- Frontend: (optional) add minimal DOM tests for rendering safety
- Database: create isolated test DB setup/teardown
- Tests: implement unit + integration tests and add npm script

## Open questions

1. For ENH-05, what authentication mechanism is preferred (Basic auth, bearer token, or session cookie)?
2. Which roles are required beyond "staff" (e.g., admin vs librarian) and which endpoints are protected?
3. For ENH-06, should the GET /api/books response include total count for pagination (e.g., { items, total })?
4. For ENH-07, should edits be allowed for borrowed books (e.g., fixing typos), or restricted?
5. For ENH-01, should ISBN be validated as unique and if so should conflicts return 409?
