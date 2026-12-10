@api
Feature: Expense API
  Background:
    Given there are no saved expenses

  @TC-011
  Scenario: Create and fetch an expense through the API
    When I POST a valid expense to "/api/expenses"
    Then the response status is 201
    And fetching it by id returns the same values

  @TC-012 @validation
  Scenario Outline: API rejects invalid expenses
    When I POST an expense with <field> set to <value>
    Then the response status is 400
    And the error mentions <field>

    Examples:
      | field    | value        |
      | amount   | 0            |
      | amount   | -5           |
      | amount   | abc          |
      | date     | 2026-13-45   |
      | category | Spaceships   |

  @TC-013
  Scenario: Unknown expense returns 404
    When I GET "/api/expenses/99999"
    Then the response status is 404

  @TC-014
  Scenario: Categories are a fixed list
    When I GET "/api/categories"
    Then the response contains "Food", "Transport" and "Other"

  @TC-015
  Scenario: Summary reflects saved expenses
    Given an expense exists with amount "10.10" and another with amount "0.20"
    When I GET "/api/summary"
    Then the total is 10.3 and the count is 2
