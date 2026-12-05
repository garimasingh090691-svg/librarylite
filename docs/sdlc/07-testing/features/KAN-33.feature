@KAN-33
Feature: Safe UI rendering of book data (stored XSS mitigation)
  As a library user
  I want the UI to render book data safely
  So that malicious book or borrower text cannot run scripts in my browser

  @KAN-33 @TC-01
  Scenario: Book list renders using safe DOM APIs
    Given the UI displays the book list
    When a book title contains characters like "<" and ">"
    Then the UI shows the characters as text
    And no script executes

  @KAN-33 @TC-02
  Scenario: Borrower display is safe (negative case)
    Given a borrowed book has borrower value "<img src=x onerror=alert(1)>"
    When the books table is rendered
    Then the page does not execute arbitrary JavaScript

  @KAN-33 @TC-03
  Scenario: Existing borrow/return buttons still work after rendering change
    Given the UI is loaded
    When I click Borrow on an available book and enter a borrower name
    Then the status updates to borrowed after refresh
