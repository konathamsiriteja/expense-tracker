# Expense Tracker (v1)

A deliberately small expense tracker used as the base application for an AI-assistant-driven SDLC capstone.
Stack: Node.js 22+ + Express, SQLite (Node built-in `node:sqlite`), plain HTML/CSS/JS frontend, Playwright for automation.

## v1 scope

- Add, edit and delete expenses (amount, date, category, optional description)
- Table of expenses, newest first
- Fixed category list
- Running total and count

Not in v1 (candidate enhancements): filters/search, charts, budgets, CSV import/export, authentication, recurring expenses.

## Prerequisites

- Node.js 22.13 or newer (SQLite is built in, so no C++ build tools are needed)
- npm

## Run locally

```bash
npm install
npm run seed      # optional: load sample data
npm start         # http://localhost:3000
```

Use `PORT=4000 npm start` to change the port, or `DB_PATH=/path/to/file.sqlite` to change the database file.
The database file is created automatically at `server/db/expenses.sqlite` from `server/db/schema.sql`.

## Run the automated tests

```bash
npm run test:install   # one-time: downloads Chromium for Playwright
npm test               # starts its own server on port 3100 with a throwaway database
npm run test:report    # open the HTML report
```

Reports are written to `tests/reports/html/` and `tests/reports/junit.xml`.
Gherkin test cases live in `tests/features/expenses.feature`; every `@TC-xxx` tag matches a test title in `tests/e2e/`.

## API

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/categories` | Fixed category list |
| GET | `/api/summary` | `{ total, count }` |
| GET | `/api/expenses` | List, newest first |
| GET | `/api/expenses/:id` | Single expense |
| POST | `/api/expenses` | Create |
| PUT | `/api/expenses/:id` | Update |
| DELETE | `/api/expenses/:id` | Delete (204) |

Expense body: `{ "amount": 12.5, "date": "2026-12-09", "category": "Food", "description": "Lunch" }`.
Validation failures return `400` with `{ "error": "...", "fields": { "amount": "..." } }`.

## Project layout

```
server/src/   Express app, routes, validation, db access
server/db/    schema.sql, seed.sql
public/       index.html, styles.css, app.js
tests/        features/ (Gherkin), e2e/ (Playwright), reports/ (generated)
scripts/      seed script
docs/         FRD, HLD, LLD, wireframes (synced to Confluence)
```
