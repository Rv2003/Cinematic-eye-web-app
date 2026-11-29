Feature: Authentication and Route Protection
  As a visitor
  I want to access the login page and be protected from unauthorized routes
  So that user accounts and admin dashboards remain secure

  Scenario: Login page displays sign-in form elements
    Given I open the login page
    Then the login heading is visible
    And the email and password fields are displayed

  Scenario: Unauthenticated visitor is redirected from admin dashboard to login
    Given I am not logged in
    When I navigate directly to the admin dashboard
    Then I am redirected to the login page
