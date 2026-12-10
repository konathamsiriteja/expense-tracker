const express = require('express');
const { CATEGORIES } = require('../constants');
const { validateExpense } = require('../validation');

const toApi = (row) => ({
  id: row.id,
  amount: row.amount_cents / 100,
  date: row.expense_date,
  category: row.category,
  description: row.description,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid expense id.' });
    return null;
  }
  return id;
}

module.exports = function expensesRouter(db) {
  const router = express.Router();

  const stmts = {
    list: db.prepare('SELECT * FROM expenses ORDER BY expense_date DESC, id DESC'),
    get: db.prepare('SELECT * FROM expenses WHERE id = ?'),
    insert: db.prepare(
      'INSERT INTO expenses (amount_cents, expense_date, category, description) VALUES (?, ?, ?, ?)'
    ),
    update: db.prepare(
      `UPDATE expenses
          SET amount_cents = ?, expense_date = ?, category = ?, description = ?, updated_at = datetime('now')
        WHERE id = ?`
    ),
    remove: db.prepare('DELETE FROM expenses WHERE id = ?'),
    summary: db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS total, COUNT(*) AS count FROM expenses'),
  };

  router.get('/categories', (_req, res) => res.json(CATEGORIES));

  router.get('/summary', (_req, res) => {
    const { total, count } = stmts.summary.get();
    res.json({ total: total / 100, count });
  });

  router.get('/expenses', (_req, res) => {
    res.json(stmts.list.all().map(toApi));
  });

  router.get('/expenses/:id', (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;
    const row = stmts.get.get(id);
    if (!row) return res.status(404).json({ error: 'Expense not found.' });
    res.json(toApi(row));
  });

  router.post('/expenses', (req, res) => {
    const { errors, value } = validateExpense(req.body);
    if (errors) return res.status(400).json({ error: 'Validation failed.', fields: errors });
    const info = stmts.insert.run(value.amountCents, value.date, value.category, value.description);
    res.status(201).json(toApi(stmts.get.get(info.lastInsertRowid)));
  });

  router.put('/expenses/:id', (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;
    if (!stmts.get.get(id)) return res.status(404).json({ error: 'Expense not found.' });
    const { errors, value } = validateExpense(req.body);
    if (errors) return res.status(400).json({ error: 'Validation failed.', fields: errors });
    stmts.update.run(value.amountCents, value.date, value.category, value.description, id);
    res.json(toApi(stmts.get.get(id)));
  });

  router.delete('/expenses/:id', (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;
    const info = stmts.remove.run(id);
    if (info.changes === 0) return res.status(404).json({ error: 'Expense not found.' });
    res.status(204).end();
  });

  return router;
};
