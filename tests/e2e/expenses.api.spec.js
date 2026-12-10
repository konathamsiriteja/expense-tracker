const { test, expect } = require('@playwright/test');
const { resetData, createExpense, DEFAULT_EXPENSE } = require('./helpers');

test.beforeEach(async ({ request }) => {
  await resetData(request);
});

test('TC-011 create and fetch an expense through the API', async ({ request }) => {
  const created = await request.post('/api/expenses', { data: DEFAULT_EXPENSE });
  expect(created.status()).toBe(201);
  const body = await created.json();

  const fetched = await request.get(`/api/expenses/${body.id}`);
  expect(fetched.status()).toBe(200);
  expect(await fetched.json()).toMatchObject({
    amount: 20,
    date: '2026-12-01',
    category: 'Food',
    description: 'Lunch',
  });
});

const invalidCases = [
  ['amount', 0],
  ['amount', -5],
  ['amount', 'abc'],
  ['date', '2026-13-45'],
  ['category', 'Spaceships'],
];

for (const [field, value] of invalidCases) {
  test(`TC-012 API rejects invalid ${field}: ${JSON.stringify(value)}`, async ({ request }) => {
    const res = await request.post('/api/expenses', { data: { ...DEFAULT_EXPENSE, [field]: value } });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(Object.keys(body.fields)).toContain(field);
  });
}

test('TC-013 unknown expense returns 404', async ({ request }) => {
  const res = await request.get('/api/expenses/99999');
  expect(res.status()).toBe(404);
});

test('TC-014 categories are a fixed list', async ({ request }) => {
  const res = await request.get('/api/categories');
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual(expect.arrayContaining(['Food', 'Transport', 'Other']));
});

test('TC-015 summary reflects saved expenses without rounding drift', async ({ request }) => {
  await createExpense(request, { amount: 10.1 });
  await createExpense(request, { amount: 0.2 });
  const res = await request.get('/api/summary');
  expect(await res.json()).toEqual({ total: 10.3, count: 2 });
});
