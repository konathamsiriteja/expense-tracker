@expenses
Feature: Manage expenses
  As a person tracking my spending
  I want to add, edit and delete expenses
  So that I always know how much I have spent

  Background:
    Given the expense tracker is open
    And there are no saved expenses

  @TC-001 @ui @smoke
  Scenario: Empty state is shown when there are no expenses
    Then I see the message "No expenses yet. Add your first one using the form."
    And the total spent is "0.00"
    And the expense count is "0 expenses"

  @TC-002 @ui @smoke
  Scenario: Add a valid expense
    When I add an expense with amount "12.50", date "2026-12-09", category "Food" and description "Lunch"
    Then the expense list contains 1 row
    And the row shows "2026-12-09", "Food", "Lunch" and "12.50"
    And the total spent is "12.50"
    And the expense count is "1 expense"

  @TC-003 @ui
  Scenario: Total is the sum of all expenses
    When I add an expense with amount "12.50", date "2026-12-09", category "Food" and description "Lunch"
    And I add an expense with amount "7.25", date "2026-12-08", category "Transport" and description "Bus"
    Then the total spent is "19.75"
    And the expense count is "2 expenses"

  @TC-004 @ui @validation
  Scenario: Amount is required
    When I submit the form without entering an amount
    Then I see the amount error "Enter an amount as a number."
    And no expense is added

  @TC-005 @ui @validation
  Scenario: Category is required
    When I enter an amount of "10" and submit without choosing a category
    Then I see the category error "Choose a category from the list."
    And no expense is added

  @TC-006 @ui
  Scenario: Edit an existing expense
    Given an expense exists with amount "20.00", date "2026-12-01", category "Food" and description "Lunch"
    When I edit that expense and change the amount to "25.50"
    Then the row shows "25.50"
    And the total spent is "25.50"
    And the form returns to "Add an expense" mode

  @TC-007 @ui
  Scenario: Cancel an edit
    Given an expense exists with amount "20.00", date "2026-12-01", category "Food" and description "Lunch"
    When I start editing that expense and then choose "Cancel edit"
    Then the form returns to "Add an expense" mode
    And the row still shows "20.00"

  @TC-008 @ui
  Scenario: Delete an expense after confirming
    Given an expense exists with amount "20.00", date "2026-12-01", category "Food" and description "Lunch"
    When I delete that expense and confirm
    Then the empty state is shown
    And the total spent is "0.00"

  @TC-009 @ui
  Scenario: Keep an expense when deletion is cancelled
    Given an expense exists with amount "20.00", date "2026-12-01", category "Food" and description "Lunch"
    When I delete that expense and dismiss the confirmation
    Then the expense list contains 1 row

  @TC-010 @ui
  Scenario: Newest expenses are listed first
    Given an expense exists with amount "5.00", date "2026-11-01", category "Other" and description "Older"
    And an expense exists with amount "6.00", date "2026-12-01", category "Other" and description "Newer"
    Then the first row has the date "2026-12-01"
