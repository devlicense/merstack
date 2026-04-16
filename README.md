# CourtSync — MERN Stack Learning Project

A full-stack badminton court booking platform, built as a **realistic buggy codebase** for students to learn by fixing. You get a working app scaffolded with real-world patterns — and a curated set of tickets describing intentional bugs, missing features, and refactoring opportunities that mirror what you'd see on a real engineering team.

This is the **parent repo**. Fork it, clone it, get it running, then pick up tickets one by one.

---

## What's inside

```
merstack/
├── courtsync-backend/          Express + Mongoose API
├── courtsync-frontend/         Next.js 16 (App Router) + Tailwind + Shadcn
└── docs/
    ├── API.md                  Full API reference — endpoints, auth, payloads
    ├── FEATURES.md             Product features + user roles + main flows
    ├── ARCHITECTURE.md         Stack choices, directory layout, patterns
    └── SEED_DATA.md            Seed accounts + sample data overview
```

---

## The stack

| Layer | Choice | Why |
|---|---|---|
| **Database** | MongoDB Atlas | Free tier, managed, familiar |
| **Cache / Locks** | Upstash Redis | Serverless Redis for slot locks, rate limits |
| **Backend** | Node 20 + Express 4 | Mature, matches most job listings |
| **Frontend** | Next.js 16 (App Router) | Modern React, Server Components, Turbopack |
| **Styling** | Tailwind + Shadcn UI | Utility-first, accessible primitives |
| **State** | Zustand (client) + TanStack Query (server) | Lightweight, typed |
| **Auth** | JWT access tokens | Standard pattern, good to learn |

The project **requires only MongoDB Atlas** as an external service. Redis is used for a few features (slot locking, rate limiting) but is optional in dev — the app runs without it, just with weaker guarantees. No Cloudinary, no third-party file storage, no payment gateway — everything is mocked in-app.

---

## Prerequisites

Before you start:

- **Node.js 20+** ([nvm](https://github.com/nvm-sh/nvm) if you need multiple versions)
- **A MongoDB Atlas account** (free M0 cluster is enough) — [sign up](https://www.mongodb.com/cloud/atlas/register)
- **Git**

Recommended:
- **VS Code** with the ESLint and Tailwind extensions
- **MongoDB Compass** or the Atlas web UI for poking around the DB
- Chrome or Firefox with React DevTools

---

## First-time setup

### 1. Clone the repo

```bash
git clone <your-fork-url> merstack
cd merstack
```

### 2. Spin up MongoDB Atlas

1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com/)
2. Database Access → add a user with password
3. Network Access → add your IP (or `0.0.0.0/0` for dev — tighten for production)
4. Connect → Drivers → copy the connection string (looks like `mongodb+srv://user:pass@cluster.xxx.mongodb.net/`)

### 3. Backend setup

```bash
cd courtsync-backend
cp .env.example .env
```

Open `.env` and fill in at minimum:

```ini
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/courtsync
JWT_SECRET=courtsync-dev-secret-change-me
FRONTEND_URL=http://localhost:3000
```

Redis is optional in dev — if you leave `REDIS_URL` as the placeholder, the backend logs a warning and continues. Features that need Redis (distributed slot locking, etc.) degrade gracefully.

Install and seed:

```bash
npm install
npm run seed    # populates realistic sample data (users, venues, slots, bookings, reviews)
npm run dev     # starts on port 5000
```

You should see:
```
✓ MongoDB connected
🏸 CourtSync API running on port 5000
```

### 4. Frontend setup

In a new terminal:

```bash
cd courtsync-frontend
cp .env.example .env.local
```

Open `.env.local`:

```ini
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Install and run:

```bash
npm install
npm run dev     # starts on port 3000
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Log in with seeded accounts

The seed script creates real users you can log in as. See [`docs/SEED_DATA.md`](docs/SEED_DATA.md) for the full list. Quick reference:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@courtsync.com` | `admin123` |
| Owner | `owner1@courtsync.com` | `owner123` |
| Player | `player1@courtsync.com` | `player123` |

---

## How to work on a ticket

Each ticket is a self-contained issue describing a bug, missing feature, or refactor. Your instructor / the DevLicense preview tool hands you tickets one at a time. A ticket gives you:

- **Title + description** — what's wrong and why it matters
- **Affected files** — where the bug lives
- **Steps to reproduce** — how to see the broken behavior yourself
- **Expected vs current behavior** — the target
- **Hints** (3 levels: gentle → direction → specific) — use only if stuck
- **Acceptance criteria** — your checklist for "done"

Typical workflow:

1. **Read the whole ticket first.** Don't skip to hints
2. **Reproduce the bug** before you touch any code — if you can't reproduce, you can't verify the fix
3. **Branch:** `git checkout -b fix/BE-04-slot-generator`
4. **Fix.** Stick to the files listed in `affectedFiles` — changes outside that scope usually indicate you've gone off-track
5. **Verify against the acceptance criteria** one by one
6. **Commit with the ticket ID:** `git commit -m "BE-04: Loop slot generation across date range, fix endTime math"`
7. **Push + open a PR** with the ticket ID in the title

---

## Useful commands

### Backend

```bash
npm run dev         # start with nodemon (auto-reload on save)
npm start           # production-style start, no auto-reload
npm run seed        # wipe + reseed the database
```

### Frontend

```bash
npm run dev         # Turbopack dev server on :3000
npm run build       # production build
npm start           # serve the production build
npm run lint        # eslint
```

---

## Troubleshooting

<details>
<summary><strong>Backend won't connect to Mongo</strong></summary>

- Check `MONGODB_URI` in `.env` — it must include the database name at the end (`/courtsync`)
- Atlas Network Access — your current IP must be allowlisted
- Double-check the user password isn't escaped wrong (special chars need URL-encoding)
</details>

<details>
<summary><strong>Seed fails with "duplicate key" errors</strong></summary>

The seed wipes existing collections first. If it still fails, manually drop the database via Atlas UI or Compass and re-run `npm run seed`.
</details>

<details>
<summary><strong>Frontend shows "Network Error" on every request</strong></summary>

- Backend must be running on port 5000
- `NEXT_PUBLIC_API_URL` in `.env.local` must point at it
- Browser devtools → Network tab → check if the request is going to the right URL and CORS is passing
</details>

<details>
<summary><strong>Port already in use</strong></summary>

Kill the stale process. On Windows: `netstat -ano | findstr :5000` → `taskkill /PID <pid> /F`. On Mac/Linux: `lsof -i :5000` → `kill -9 <pid>`.
</details>

<details>
<summary><strong>Slow installs</strong></summary>

Both repos include `package-lock.json`. Prefer `npm ci` over `npm install` after the first setup — it's faster and deterministic.
</details>

---

## Docs

- **[docs/API.md](docs/API.md)** — All REST endpoints grouped by resource, with auth requirements
- **[docs/FEATURES.md](docs/FEATURES.md)** — What the app does, from a user perspective
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — How the code is organized, key patterns, gotchas
- **[docs/SEED_DATA.md](docs/SEED_DATA.md)** — Seed accounts, sample data sizes, quick reference

---

## A note on "bugs"

Some things in this codebase are intentionally broken or incomplete. Don't fix bugs you weren't assigned — other students are working on them. Stay inside your ticket's scope. If you spot something that looks weird outside your scope, note it and move on; an instructor may already have a ticket for it.

Happy shipping. 🏸
