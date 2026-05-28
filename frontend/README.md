# Frontend — Next.js 16 + Tailwind v4 + Axios

See `../docs/` for the guides.

## Quick start

```bash
npm install
npm run dev
# → http://localhost:3005
```

> Requires the backend to be running on `http://localhost:3000`.
> If you change that, set `NEXT_PUBLIC_API_URL` in `.env.local`.

## Pages

```
/login                      public
/register                   public
/forgot-password            public
/reset-password?token=...   public
/dashboard                  auth (stats)
/dashboard/products         auth — independent CRUD example
/dashboard/posts            auth — 1:N + N:M example
/dashboard/categories       auth
/dashboard/users            ADMIN only
/dashboard/reports          auth — date range + PDF
/dashboard/profile          auth
```

## Where to look first

* `app/context/AuthContext.tsx` — login, signup, logout, hydrate session
* `app/_lib/api.ts`             — axios instance + automatic token refresh
* `app/dashboard/products/page.tsx` — the page to duplicate for any CRUD
