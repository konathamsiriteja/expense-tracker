const { CATEGORIES } = require('./constants');

const MAX_AMOUNT = 1_000_000_000;
const MAX_DESCRIPTION = 200;

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/**
 * Validates an expense payload.
 * Returns { errors: { field: message }, value } where value is normalised
 * (amount in cents) when there are no errors.
 */
function validateExpense(body) {
  const errors = {};
  const input = body && typeof body === 'object' ? body : {};

  const amount = Number(input.amount);
  if (input.amount === undefined || input.amount === null || input.amount === '' || !Number.isFinite(amount)) {
    errors.amount = 'Enter an amount as a number.';
  } else if (amount <= 0) {
    errors.amount = 'Amount must be greater than 0.';
  } else if (amount > MAX_AMOUNT) {
    errors.amount = 'Amount is too large.';
  } else if (Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6) {
    errors.amount = 'Use at most 2 decimal places.';
  }

  if (!isValidIsoDate(input.date)) {
    errors.date = 'Enter a valid date (YYYY-MM-DD).';
  }

  if (!CATEGORIES.includes(input.category)) {
    errors.category = 'Choose a category from the list.';
  }

  const description = input.description == null ? '' : String(input.description).trim();
  if (description.length > MAX_DESCRIPTION) {
    errors.description = `Description must be ${MAX_DESCRIPTION} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors: null,
    value: {
      amountCents: Math.round(amount * 100),
      date: input.date,
      category: input.category,
      description,
    },
  };
}

module.exports = { validateExpense, isValidIsoDate };
