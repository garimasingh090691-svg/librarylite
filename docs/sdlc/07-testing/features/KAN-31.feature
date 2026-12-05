Feature: KAN-31 - Lending state transitions

  @KAN-31 @TC-02
  Scenario: Borrowing an available book sets status and borrower
    Given there is an available book
    When I POST to "/api/books/{id}/borrow" with borrower "Alex"
    Then the response status should be 200
    And the response body should have status "borrowed"
    And the response body should have borrower "Alex"

  @KAN-31 @TC-03
  Scenario: Returning a borrowed book clears borrower and sets available
    Given there is a borrowed book
    When I POST to "/api/books/{id}/return"
    Then the response status should be 200
    And the response body should have status "available"
    And the response body should have borrower null

  @KAN-31 @TC-06
  Scenario: Existing borrow/return buttons still work via UI
    Given the UI is loaded
    When I click Borrow on the first available book and enter a borrower name
    Then the status should update to show the book is borrowed
    When I click Return on that book
    Then the status should update to show the book is available
