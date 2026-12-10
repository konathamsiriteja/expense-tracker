-- Expense Tracker v1 schema (SQLite)
-- Amounts are stored as integer cents to avoid floating point errors.
CREATE TABLE IF NOT EXISTS expenses (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  amount_cents  INTEGER NOT NULL CHECK (amount_cents > 0),
  expense_date  TEXT    NOT NULL,              -- ISO date: YYYY-MM-DD
  category      TEXT    NOT NULL,
  description   TEXT    NOT NULL DEFAULT '',
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses (expense_date DESC);
