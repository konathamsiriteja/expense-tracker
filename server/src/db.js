const fs = require('fs');
const path = require('path');
// Built into Node 22.13+; no native compilation needed.
const { DatabaseSync } = require('node:sqlite');

const DEFAULT_DB_PATH = path.join(__dirname, '..', 'db', 'expenses.sqlite');
const SCHEMA_PATH = path.join(__dirname, '..', 'db', 'schema.sql');

function openDb(dbPath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  const resolved = path.resolve(dbPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const db = new DatabaseSync(resolved);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  return db;
}

module.exports = { openDb };
