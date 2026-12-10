const { test, expect } = require('@playwright/test');
const { resetData, createExpense, addExpenseViaUi } = require('./helpers');

// Scenarios map 1:1 to tests/features/expenses.feature (@TC-xxx tags).

test.beforeEach(async ({ page, request }) => {
  await resetData(request);
  await page.goto('/');
});

test('TC-001 empty state is shown when there are no expenses @smoke', async ({ page }) => {
  await expect(page.getByTestId('empty-state')).toHaveText(
    'No expenses yet. Add your first one using the form.'
  );
  await expect(page.getByTestId('total-amount')).toHaveText('0.00');
  await expect(page.getByTestId('expense-count')).toHaveText('0 expenses');
});

test('TC-002 add a valid expense @smoke', async ({ page }) => {
  await addExpenseViaUi(page, { amount: '12.50', date: '2026-12-09', category: 'Food', description: 'Lunch' });

  const rows = page.getByTestId('expense-row');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('2026-12-09');
  await expect(rows.first()).toContainText('Food');
  await expect(rows.first()).toContainText('Lunch');
  await expect(rows.first()).toContainText('12.50');
  await expect(page.getByTestId('total-amount')).toHaveText('12.50');
  await expect(page.getByTestId('expense-count')).toHaveText('1 expense');
});

test('TC-003 total is the sum of all expenses', async ({ page }) => {
  await addExpenseViaUi(page, { amount: '12.50', date: '2026-12-09', category: 'Food', description: 'Lunch' });
  await expect(page.getByTestId('expense-row')).toHaveCount(1);
  await addExpenseViaUi(page, { amount: '7.25', date: '2026-12-08', category: 'Transport', description: 'Bus' });
  await expect(page.getByTestId('expense-row')).toHaveCount(2);

  await expect(page.getByTestId('total-amount')).toHaveText('19.75');
  await expect(page.getByTestId('expense-count')).toHaveText('2 expenses');
});

test('TC-004 amount is required', async ({ page }) => {
  await page.getByTestId('btn-submit').click();
  await expect(page.getByTestId('error-amount')).toHaveText('Enter an amount as a number.');
  await expect(page.getByTestId('expense-row')).toHaveCount(0);
});

test('TC-005 category is required', async ({ page }) => {
  await page.getByTestId('input-amount').fill('10');
  await page.getByTestId('btn-submit').click();
  await expect(page.getByTestId('error-category')).toHaveText('Choose a category from the list.');
  await expect(page.getByTestId('expense-row')).toHaveCount(0);
});

test('TC-006 edit an existing expense', async ({ page, request }) => {
  await createExpense(request);
  await page.reload();

  await page.getByTestId('btn-edit').click();
  await expect(page.getByTestId('form-title')).toHaveText('Edit expense');
  await page.getByTestId('input-amount').fill('25.50');
  await page.getByTestId('btn-submit').click();

  await expect(page.getByTestId('expense-row').first()).toContainText('25.50');
  await expect(page.getByTestId('total-amount')).toHaveText('25.50');
  await expect(page.getByTestId('form-title')).toHaveText('Add an expense');
});

test('TC-007 cancel an edit', async ({ page, request }) => {
  await createExpense(request);
  await page.reload();

  await page.getByTestId('btn-edit').click();
  await page.getByTestId('input-amount').fill('99');
  await page.getByTestId('btn-cancel').click();

  await expect(page.getByTestId('form-title')).toHaveText('Add an expense');
  await expect(page.getByTestId('expense-row').first()).toContainText('20.00');
});

test('TC-008 delete an expense after confirming', async ({ page, request }) => {
  await createExpense(request);
  await page.reload();

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByTestId('btn-delete').click();

  await expect(page.getByTestId('empty-state')).toBeVisible();
  await expect(page.getByTestId('total-amount')).toHaveText('0.00');
});

test('TC-009 keep an expense when deletion is cancelled', async ({ page, request }) => {
  await createExpense(request);
  await page.reload();

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByTestId('btn-delete').click();

  await expect(page.getByTestId('expense-row')).toHaveCount(1);
});

test('TC-010 newest expenses are listed first', async ({ page, request }) => {
  await createExpense(request, { amount: 5, date: '2026-11-01', category: 'Other', description: 'Older' });
  await createExpense(request, { amount: 6, date: '2026-12-01', category: 'Other', description: 'Newer' });
  await page.reload();

  await expect(page.getByTestId('expense-row').first()).toContainText('2026-12-01');
});
