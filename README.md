# LIFE OS — personal life management system

A full personal command center in one app: dashboard, tasks, calendar, goals, projects, finance,
notes, habits, reminders, reports, global search and settings. Arabic and English with full RTL,
dark charcoal + orange theme, installable as a home-screen app (PWA).

**Live:** https://lifeos-2j7.pages.dev

## Stack

| Part | What it is |
| --- | --- |
| `src/` | React 18 + Vite + Tailwind front end (one file per section) |
| `functions/api/[[path]].js` | The whole backend as Cloudflare Pages Functions |
| D1 (SQLite) | Users, sessions, and one JSON document per module |
| `public/` | PWA manifest, service worker, icon |

## The 12 sections

Home dashboard · Tasks · Calendar · Goals & planning · Projects · Money · Notes · Habits ·
Reminders · Reports · Global search · Settings.

Each section is stored as one JSON document per user per module
(`settings, tasks, events, goals, projects, txns, budgets, debts, notes, habits, reminders`),
loaded in one call on mount and saved per module on change.

## Auth

- Single user per database: name + passcode, set on first run.
- Passcodes are PBKDF2-SHA256, 50,000 iterations, per-user salt.
- Sessions are HttpOnly, SameSite=Lax cookies holding a random token; only the token hash is stored.
- 6 wrong tries per IP locks sign-in for 15 minutes (`login_attempts`).

## Layout

```
src/                 front end (pages, components, lib)
  App.jsx            shell, routing, layout, sidebar / bottom nav
  lib/store.jsx      app state: loads every module on mount, saves on change
  lib/api.js         fetch wrapper for /api/*
  pages/             one file per section
functions/api/[[path]].js   backend (auth, sessions, per-module documents)
public/              manifest, service worker, icon
schema.sql           D1 tables
wrangler.toml        Pages project + D1 binding
deploy.sh            build + deploy helper
```

## Rebuild and deploy

Needs Node 18+ and a Cloudflare account with a Pages project named `lifeos`.

```bash
npm install
npx vite build
```

Deploying needs an API token with **Cloudflare Pages: Edit** and **D1: Edit**:

```bash
export CLOUDFLARE_API_TOKEN=...   # My Profile > API Tokens
export CLOUDFLARE_ACCOUNT_ID=...  # Workers & Pages overview
./deploy.sh                       # npm install + build + wrangler pages deploy
```

No token or account id is in this repo. `wrangler.toml` binds a D1 database to the Functions code
as `DB`; replace `database_id` with your own:

```toml
[[d1_databases]]
binding = "DB"
database_name = "lifeos"
database_id   = "<your-d1-database-id>"
```

Apply the schema to a fresh database (only needed if you recreate it):

```bash
npx wrangler d1 execute lifeos --remote --file=schema.sql
```

Pages takes 5-10 seconds to serve new Functions code after a deploy. If a new API route 404s, wait
and retry before debugging.

## API (all under /api)

- `GET  /api/me` — `{setup, name, authed}`, tells the app whether to show the first-run screen
- `POST /api/setup` — `{name, passcode}`, creates the single user (only while no user exists)
- `POST /api/login` — `{passcode}`, 6 wrong tries per IP locks for 15 minutes
- `POST /api/logout`
- `POST /api/passcode` — change passcode (needs the current one)
- `GET  /api/state` — every module document in one call
- `PUT  /api/doc` — `{module, body}`, saves one module
- `GET  /api/restore` — JSON dump of everything, for backup

## Notes

- Routing is hash based (`/#/tasks`); share the bare domain.
- Money amounts are plain numbers in EGP by default (`settings.currency`); no external payment code.
- Reminders fire only while the app is open (no push server). Task attachments are not implemented.
- Concurrency is last-write-wins per module document.
