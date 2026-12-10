const { expect } = require('@playwright/test');

const DEFAULT_EXPENSE = {
  amount: 20,
  date: '2026-12-01',
  category: 'Food',
  description: 'Lunch',
};

/** Remove every saved expense through the public API. */
async function resetData(request) {
  const res = await request.get('/api/expenses');
  expect(res.ok()).toBeTruthy();
  for (const e of await res.json()) {
    const del = await request.delete(`/api/expenses/${e.id}`);
    expect(del.status()).toBe(204);
  }
}

/** Create an expense through the API and return it. */
async function createExpense(request, overrides = {}) {
  const res = await request.post('/api/expenses', { data: { ...DEFAULT_EXPENSE, ...overrides } });
  expect(res.status()).toBe(201);
  return res.json();
}

/** Fill and submit the add-expense form in the UI. */
async function addExpenseViaUi(page, { amount, date, category, description = '' }) {
  await page.getByTestId('input-amount').fill(String(amount));
  await page.getByTestId('input-date').fill(date);
  await page.getByTestId('input-category').selectOption(category);
  await page.getByTestId('input-description').fill(description);
  await page.getByTestId('btn-submit').click();
}

module.exports = { resetData, createExpense, addExpenseViaUi, DEFAULT_EXPENSE };
