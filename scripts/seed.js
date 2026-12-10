// Loads server/db/seed.sql if the expenses table is empty.
const fs = require('fs');
const path = require('path');
const { openDb } = require('../server/src/db');

const db = openDb();
const { count } = db.prepare('SELECT COUNT(*) AS count FROM expenses').get();
if (count > 0) {
  console.log(`Skipped seeding: ${count} expense(s) already exist.`);
} else {
  db.exec(fs.readFileSync(path.join(__dirname, '..', 'server', 'db', 'seed.sql'), 'utf8'));
  console.log('Seed data loaded.');
}
db.close();
