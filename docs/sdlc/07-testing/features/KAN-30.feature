Feature: KAN-30 - Server-side validation and consistent API errors

  @KAN-30 @TC-01
  Scenario: Create book succeeds with valid payload
    Given the API is running
    When I POST to "/api/books" with a valid book payload
    Then the response status should be 201
    And the response body should contain a numeric "id"
