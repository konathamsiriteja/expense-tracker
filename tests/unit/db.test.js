const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../../server/src/db');

function withTempDb(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'expense-unit-'));
  const file = path.join(dir, 'test.sqlite');
  const db = openDb(file);
  try {
    return fn(db, file);
  } finally {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const insert = (db, cents, date = '2026-12-09', category = 'Food', description = '') =>
  db
    .prepare('INSERT INTO expenses (amount_cents, expense_date, category, description) VALUES (?, ?, ?, ?)')
    .run(cents, date, category, description);

test('openDb creates the database file and the expenses table', () => {
  withTempDb((db, file) => {
    assert.ok(fs.existsSync(file));
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='expenses'").get();
    assert.equal(row.name, 'expenses');
  });
});

test('openDb can be called twice on the same file without losing data', () => {
  withTempDb((db, file) => {
    insert(db, 500);
    const second = openDb(file);
    try {
      assert.equal(second.prepare('SELECT COUNT(*) AS n FROM expenses').get().n, 1);
    } finally {
      second.close();
    }
  });
});

test('openDb creates missing parent folders', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'expense-unit-'));
  const file = path.join(dir, 'nested', 'deeper', 'test.sqlite');
  const db = openDb(file);
  try {
    assert.ok(fs.existsSync(file));
  } finally {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('rows get an id, default description and timestamps', () => {
  withTempDb((db) => {
    const { lastInsertRowid } = db
      .prepare('INSERT INTO expenses (amount_cents, expense_date, category) VALUES (?, ?, ?)')
      .run(100, '2026-12-09', 'Food');
    const row = db.prepare('SELECT * FROM expenses WHERE id = ?').get(lastInsertRowid);
    assert.equal(row.description, '');
    assert.ok(row.created_at);
    assert.ok(row.updated_at);
  });
});

test('database refuses an amount of zero or less', () => {
  withTempDb((db) => {
    assert.throws(() => insert(db, 0));
    assert.throws(() => insert(db, -100));
  });
});

test('database refuses a missing date or category', () => {
  withTempDb((db) => {
    assert.throws(() => db.prepare('INSERT INTO expenses (amount_cents, category) VALUES (1, ?)').run('Food'));
    assert.throws(() => db.prepare('INSERT INTO expenses (amount_cents, expense_date) VALUES (1, ?)').run('2026-12-09'));
  });
});

test('list query returns newest date first, then newest id', () => {
  withTempDb((db) => {
    insert(db, 100, '2026-11-01');
    insert(db, 200, '2026-12-01');
    insert(db, 300, '2026-12-01');
    const ids = db.prepare('SELECT id FROM expenses ORDER BY expense_date DESC, id DESC').all().map((r) => r.id);
    assert.deepEqual(ids, [3, 2, 1]);
  });
});

test('summary query sums cents exactly and returns zero for an empty table', () => {
  withTempDb((db) => {
    const sql = 'SELECT COALESCE(SUM(amount_cents), 0) AS total, COUNT(*) AS count FROM expenses';
    assert.deepEqual({ ...db.prepare(sql).get() }, { total: 0, count: 0 });
    insert(db, 1010);
    insert(db, 20);
    assert.deepEqual({ ...db.prepare(sql).get() }, { total: 1030, count: 2 });
  });
});

test('delete reports how many rows it removed', () => {
  withTempDb((db) => {
    insert(db, 100);
    assert.equal(db.prepare('DELETE FROM expenses WHERE id = ?').run(1).changes, 1);
    assert.equal(db.prepare('DELETE FROM expenses WHERE id = ?').run(1).changes, 0);
  });
});
