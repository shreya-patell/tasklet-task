# Tasklet — Full-Stack To Do List

A small full-stack task manager: a Node/Express REST API backed by SQLite, and a
React (Vite) client. Built as a take-home engineering exercise.

```
todo-app/
├── backend/    Express REST API (JWT auth, SQLite storage, Jest tests)
└── frontend/   React + Vite client (Vitest tests)
```

## Quick start (macOS)

Prerequisites: **Node.js 18+** and **npm** (check with `node -v`). If you don't
have Node, install it with `brew install node` or from nodejs.org.

### 1. Backend

```bash
cd backend
cp .env.example .env      # defaults work fine for local dev
npm install
npm test                  # 23 tests, ~95% coverage
npm start                 # runs on http://localhost:4000
```

The API uses a file-based SQLite database (`backend/data.db`), created
automatically on first run — no separate database server needed.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm test                  # component + API-client tests
npm run dev                # runs on http://localhost:5173
```

Open `http://localhost:5173`, create an account, and start adding tasks. The
frontend talks to the backend at `http://localhost:4000/api` by default; to
point it elsewhere, set `VITE_API_URL` in a `frontend/.env` file.

### Running both at once

Two terminals is simplest for local dev (`backend: npm start`,
`frontend: npm run dev`). For a single-command option, run `npm start` and
`npm run dev` from separate panes/tabs, or wire up `concurrently` in a root
`package.json` if you'd like — omitted here to keep the two services decoupled
and easy to reason about independently.

## Deploying to the cloud (bonus)

The two services are decoupled and stateless-except-for-SQLite, so a simple,
free-tier-friendly setup:

**Backend → Render / Fly.io / Railway**
1. Push this repo to GitHub.
2. Create a new "Web Service" pointing at `backend/`, build command
   `npm install`, start command `npm start`.
3. Set env vars `JWT_SECRET` (long random string) and `PORT` (usually
   provided automatically by the platform).
4. SQLite works fine for a demo, but most of these platforms use ephemeral
   disks — for anything persistent, attach a volume (Fly.io/Render both
   support this) or swap in a managed Postgres instance (see "Robustness"
   below for what that swap would involve).

**Frontend → Vercel / Netlify**
1. Point the project at `frontend/`, build command `npm run build`, output
   directory `dist`.
2. Set the `VITE_API_URL` environment variable to your deployed backend's
   URL, e.g. `https://tasklet-api.onrender.com/api`.
3. Both platforms auto-deploy on push to `main`.

**Containerized alternative (AWS/GCP/Azure):** each service already has a
single, clear entry point (`backend/src/server.js`,
`frontend` static build via `npm run build`), so wrapping each in a small
Dockerfile and deploying to ECS/Cloud Run/App Service is a couple hours of
work — not included here since the assignment marks deployment optional, but
happy to build this out live if useful.

## Approach

I treated this as a small production service, not a demo: real password
hashing, real auth on every task route, ownership checks so users only ever
see their own tasks, input validation with proper HTTP status codes, and a
test suite that actually exercises the failure paths (missing auth, 404s,
duplicate usernames, cross-user isolation) rather than just the happy path.

**Backend** — Express, `better-sqlite3` (synchronous, no async footguns,
zero external services to stand up), JWT for stateless auth, bcrypt for
password hashing. Routes follow REST conventions (`GET/POST/PUT/DELETE
/api/tasks`) with a dedicated `PATCH /api/tasks/reorder` for persisting
drag-and-drop order — reordering is a distinct operation from editing a
task's content, so it gets its own endpoint and its own status codes.
Data access is isolated in `src/db/*.js` so routes stay thin and testable,
and `src/app.js` is separated from `src/server.js` so tests can exercise the
Express app directly with Supertest, without binding a real port.

**Frontend** — React + Vite, React Router for the three screens (login,
list, detail), a small `AuthContext` for the token/session, and a thin
`api/client.js` wrapper around `fetch` so components never touch raw HTTP.
Drag-to-reorder is implemented with native HTML5 drag events (no extra
dependency) and disabled while a search filter is active, since reordering
a filtered subset doesn't have an unambiguous meaning against the full list.

## Features completed

- Register / log in (JWT-based session, persisted in `localStorage`)
- List view: all of a user's tasks, with completion state
- Create a task (quick-add inline, or "Add with details" for a description)
- Full task detail screen: view, edit title/description/completed, delete
- Delete from either the list row or the detail screen
- Search (debounced, filters title + description server-side)
- Drag-and-drop reordering, persisted via `PATCH /api/tasks/reorder`
- Per-user data isolation (verified by test)
- Responsive layout (single-column on mobile, two-pane login screen collapses)
- 23 backend tests (Jest/Supertest, ~95% coverage) + 12 frontend tests
  (Vitest/Testing Library)

## Given more time

**More features (~4–6 hours):**
- Due dates + a simple sort/filter (today, overdue, upcoming) — 1.5h
- Tags/categories — 1.5h
- Optimistic-UI polish: currently toggling completion and deleting update
  the UI immediately and roll back on error; I'd extend that same pattern to
  task creation and add a proper toast/undo affordance instead of a plain
  error banner — 1h
- Keyboard-driven reordering as an accessible alternative to drag-and-drop
  (arrow keys + a "move up/down" affordance) — 1h
- Password reset flow — 1h

**Robustness (~1 day):**
- Swap SQLite for Postgres for real concurrent-write safety and easier
  managed hosting; the `db/*.js` modules are already the only place that
  would need to change.
- Rate limiting on `/api/auth/*` to slow down credential stuffing.
- Structured logging (pino/winston) instead of the single startup line,
  plus request IDs for tracing.
- Refresh tokens instead of a single 7-day JWT, so a compromised token has a
  shorter blast radius.
- CI (GitHub Actions) running both test suites and `npm audit` on every PR.
- End-to-end tests (Playwright) covering the full login → create → reorder →
  delete flow through the real browser, complementing the unit/integration
  tests that exist today.
- Input sanitization/length limits already exist on the backend; I'd add
  the same client-side for snappier feedback, plus a proper design review
  pass for empty/loading/error states across slower networks.

## Tech stack

| | |
|---|---|
| Backend | Node.js, Express, better-sqlite3, jsonwebtoken, bcryptjs |
| Backend tests | Jest, Supertest |
| Frontend | React 18, React Router, Vite |
| Frontend tests | Vitest, Testing Library |
