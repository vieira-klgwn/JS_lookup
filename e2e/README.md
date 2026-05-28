# End-to-End Tests (Playwright)

Real browser automation that drives the FULL stack (Chromium → Next.js →
Nest API → Postgres) and verifies every flow.

## Prerequisites

Both servers must be running and the DB seeded:

```bash
# Terminal 1 — backend
cd backend
npm run start:dev     # or npm run start

# Terminal 2 — frontend
cd frontend
npm run dev

# (Once) seed the DB
cd backend && npm run seed
```

## Run

```bash
cd e2e
npx playwright test               # all 33 tests
npx playwright test tests/01      # one file
npx playwright test --headed      # see the browser
npx playwright show-report        # last HTML report
```

## What is covered (33 tests, ~1.5 min)

| File                            | Scope |
| ------------------------------- | ----- |
| `01-auth.spec.ts`               | smoke, login, invalid login, register, duplicate email, sidebar role-aware menu, client-side guard |
| `02-crud.spec.ts`               | admin product CRUD via UI, USER hidden admin actions, /users redirect for USER |
| `03-reports.spec.ts`            | dashboard stat cards, JSON between dates, real PDF download (`%PDF` magic bytes) |
| `04-api-edges.spec.ts`          | invalid creds, refresh issues new tokens + ROTATES old, access vs refresh token mix-up rejected, logout invalidates refresh, no-token → 401, RolesGuard on DELETE, full forgot/reset password including token-replay block |
| `05-posts-and-users.spec.ts`    | post CRUD with 1:N + N:M, ticket PDF download, admin user management |
| `06-edge-cases.spec.ts`         | UI auto-refresh on expired token, validation pipe (short pw / bad email / forbidNonWhitelisted), pagination correctness across pages, multi-user post isolation (USER 403 / ADMIN 200), full logout cleanup |

## What we FIXED during testing

1. **bcrypt 72-byte truncation broke refresh-token rotation** — JWTs share the
   same ~80-byte header+payload prefix, so `bcrypt.compare(oldToken, hash(newToken))`
   returned TRUE for every token of the same user. Old refresh tokens were
   still valid after rotation. Replaced bcrypt with SHA-256 for token
   fingerprinting (see `backend/src/auth/auth.service.ts → hashToken()`).
2. **Identical JWTs in the same second** — added a `jti` (random UUID) claim
   to every signed token so two tokens issued in the same second are still
   distinct. This is good hygiene even though SHA-256 fixed the rotation
   problem by itself.

These were real security bugs caught by E2E testing. Both verified fixed
by re-running the rotation test multiple times.
