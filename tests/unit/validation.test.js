const test = require('node:test');
const assert = require('node:assert/strict');
const { validateExpense, isValidIsoDate } = require('../../server/src/validation');
const { CATEGORIES } = require('../../server/src/constants');

const valid = { amount: 12.5, date: '2026-12-09', category: 'Food', description: 'Lunch' };

test('accepts a valid expense and converts the amount to cents', () => {
  const { errors, value } = validateExpense(valid);
  assert.equal(errors, null);
  assert.deepEqual(value, { amountCents: 1250, date: '2026-12-09', category: 'Food', description: 'Lunch' });
});

test('accepts the amount as a decimal string (what the browser form sends)', () => {
  const { errors, value } = validateExpense({ ...valid, amount: '12.50' });
  assert.equal(errors, null);
  assert.equal(value.amountCents, 1250);
});

test('converts amounts to cents without floating point drift', () => {
  assert.equal(validateExpense({ ...valid, amount: 10.1 }).value.amountCents, 1010);
  assert.equal(validateExpense({ ...valid, amount: 0.2 }).value.amountCents, 20);
  assert.equal(validateExpense({ ...valid, amount: 0.01 }).value.amountCents, 1);
});

test('description is optional and defaults to an empty string', () => {
  const { errors, value } = validateExpense({ ...valid, description: undefined });
  assert.equal(errors, null);
  assert.equal(value.description, '');
});

test('description is trimmed', () => {
  const { value } = validateExpense({ ...valid, description: '  Lunch  ' });
  assert.equal(value.description, 'Lunch');
});

for (const bad of [0, -5, '', null, undefined, 'abc', NaN, Infinity]) {
  test(`rejects amount ${String(bad)}`, () => {
    const { errors } = validateExpense({ ...valid, amount: bad });
    assert.ok(errors && errors.amount, 'expected an amount error');
  });
}

test('rejects an amount above the maximum', () => {
  assert.ok(validateExpense({ ...valid, amount: 1_000_000_001 }).errors.amount);
});

test('accepts the maximum amount', () => {
  assert.equal(validateExpense({ ...valid, amount: 1_000_000_000 }).errors, null);
});

test('rejects more than 2 decimal places', () => {
  assert.equal(validateExpense({ ...valid, amount: 1.234 }).errors.amount, 'Use at most 2 decimal places.');
});

for (const bad of ['2026-13-45', '2026-02-30', '12/09/2026', '2026-1-1', '', null, undefined, 20261209]) {
  test(`rejects date ${JSON.stringify(bad)}`, () => {
    assert.ok(validateExpense({ ...valid, date: bad }).errors.date);
  });
}

test('accepts a leap day only in a leap year', () => {
  assert.equal(isValidIsoDate('2028-02-29'), true);
  assert.equal(isValidIsoDate('2027-02-29'), false);
});

test('accepts every category in the fixed list', () => {
  for (const category of CATEGORIES) {
    assert.equal(validateExpense({ ...valid, category }).errors, null, category);
  }
});

for (const bad of ['Spaceships', 'food', '', null, undefined]) {
  test(`rejects category ${JSON.stringify(bad)}`, () => {
    assert.ok(validateExpense({ ...valid, category: bad }).errors.category);
  });
}

test('accepts a description of exactly 200 characters', () => {
  assert.equal(validateExpense({ ...valid, description: 'a'.repeat(200) }).errors, null);
});

test('rejects a description of 201 characters', () => {
  assert.ok(validateExpense({ ...valid, description: 'a'.repeat(201) }).errors.description);
});

test('reports every invalid field at once', () => {
  const { errors } = validateExpense({ amount: 0, date: 'x', category: 'y' });
  assert.deepEqual(Object.keys(errors).sort(), ['amount', 'category', 'date']);
});

test('handles a missing or non-object body without throwing', () => {
  for (const body of [undefined, null, 'text', 42]) {
    assert.ok(validateExpense(body).errors, `body: ${String(body)}`);
  }
});
