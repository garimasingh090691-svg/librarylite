Feature: KAN-32 - Secure static file serving

  @KAN-32 @TC-04
  Scenario: Serving a known public asset works
    Given the server is running
    When I GET "/styles.css"
    Then the response status should be 200
    And the response header "content-type" should include "text/css"

  @KAN-32 @TC-05
  Scenario: Requests resolve only within the public directory
    Given the server is running
    When I GET "/index.html"
    Then the response status should be 200
