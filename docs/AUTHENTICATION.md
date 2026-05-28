# Authentication — Step by Step

This template uses the **same Passport approach as the official NestJS
documentation** that you already learned, then adds three things you said
you don't fully understand yet: refresh tokens, forgot-password, role-based
authorization. Each section below explains WHY, HOW, and WHERE the code is.

---

## Files involved

```
backend/src/auth/
├── auth.module.ts            wires everything
├── auth.controller.ts        HTTP endpoints
├── auth.service.ts           all the actual logic
├── constants.ts              secrets / expiry from .env
├── local.strategy.ts         passport-local
├── jwt.strategy.ts           passport-jwt for ACCESS token
├── jwt-refresh.strategy.ts   passport-jwt for REFRESH token
├── local-auth.guard.ts       activates local.strategy
├── jwt-auth.guard.ts         activates jwt.strategy (the one you use most)
├── jwt-refresh.guard.ts      activates jwt-refresh.strategy
├── roles.guard.ts            checks @Roles() metadata
├── roles.decorator.ts        @Roles('ADMIN') etc.
├── current-user.decorator.ts @CurrentUser() shortcut
└── dto/                      shapes of request bodies
```

---

## 1. Signup / Login (the easy parts)

### What happens when the user signs up

```
POST /auth/register
body: { email, firstName, lastName, password, phoneNumber? }
```

1. `auth.controller.ts → register()` receives the body.
2. `auth.service.ts → register()`:
   * Checks that no user exists with that email (else 409 Conflict).
   * `bcrypt.hash(password, 10)` — **never** store the raw password.
   * `prisma.user.create(...)` with `role: 'USER'` (default).
   * Calls `issueTokens()` which signs an access + refresh JWT, hashes the
     refresh token, saves the hash in `user.refreshToken`, and returns both
     tokens.

### What happens when the user logs in

```
POST /auth/login
body: { email, password }
```

1. `@UseGuards(LocalAuthGuard)` runs **before** the controller method.
2. `LocalAuthGuard` activates `local.strategy.ts` which calls
   `auth.service.ts → validateUser(email, password)`.
3. `validateUser` finds the user by email and uses `bcrypt.compare` to check
   the password. If everything is good it returns the user (minus password).
4. Passport puts that user on `req.user`.
5. Our controller method calls `auth.service.ts → login(req.user)` which
   uses the same `issueTokens()` helper.

> **Why a separate strategy?** Because the LOGIN endpoint must
> NOT require a JWT (the user doesn't have one yet). It requires
> `email + password`. That's exactly what `passport-local` does.

---

## 2. Protecting routes with the access token (the bread and butter)

Three ways you will use this CONSTANTLY:

```ts
// 1) Any logged-in user can access
@UseGuards(JwtAuthGuard)
@Get('me')
me(@CurrentUser() user: any) { return user; }

// 2) Only an ADMIN can access
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Delete(':id')
remove(...) { ... }

// 3) Multiple allowed roles
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'MANAGER')
```

### Inside `JwtAuthGuard`

It just extends `AuthGuard('jwt')`. That triggers `jwt.strategy.ts` which:

* Reads the `Authorization: Bearer <token>` header.
* Verifies the signature with `JWT_ACCESS_SECRET`.
* Calls `validate()` which returns `{ userId, email, role }`.
* Passport sets that as `req.user`.

### Inside `RolesGuard`

* Uses `Reflector` to read the `@Roles('ADMIN')` metadata.
* If no `@Roles()` was set — allows anyone authenticated.
* If `@Roles(...)` was set — requires `req.user.role` to be inside it,
  otherwise throws `ForbiddenException` (403).

This is why we always pair them: `@UseGuards(JwtAuthGuard, RolesGuard)`.
`JwtAuthGuard` puts the user on the request; then `RolesGuard` checks the role.

---

## 3. REFRESH TOKENS (the part you said you don't get yet)

### Why we need them

* An **access token** has a SHORT life (e.g. 15 minutes). If someone steals
  it from a copy-pasted Postman tab or a stolen log, they can only abuse it
  for 15 minutes.
* But you don't want to ask the user to log in every 15 minutes. So you also
  issue a **refresh token** that lives for 7 days. The user keeps it
  somewhere safe (here: `localStorage`). When the access token expires, the
  frontend silently swaps the refresh token for a fresh access token. The
  user never sees it.

### Why TWO secrets (`JWT_ACCESS_SECRET` vs `JWT_REFRESH_SECRET`)

Different secrets mean a stolen access token can't be used as a refresh
token, and vice versa.

### Why we hash the refresh token in the DB

`bcrypt.hash(refreshToken, 10)` is stored on `user.refreshToken`.

* If our database leaks, the attacker only sees the hash — they cannot
  reuse it.
* On `/auth/refresh` we compare the incoming token to the hash with
  `bcrypt.compare`.
* On `/auth/logout` we just set `user.refreshToken = null`. Even if someone
  has a copy of the old refresh JWT they can't use it: the DB no longer
  matches.

### The whole refresh flow

```
       (access token expires)
Client: GET /something  → 401 from backend
Client: POST /auth/refresh
        Authorization: Bearer <REFRESH token>
Backend: JwtRefreshGuard verifies signature with JWT_REFRESH_SECRET
        → puts { userId, refreshToken } on req.user
Backend: AuthService.refreshTokens(userId, suppliedRefresh)
        → loads user, bcrypt.compare(supplied, user.refreshToken)
        → issues a NEW access + refresh pair (rotation)
Backend: returns { accessToken, refreshToken, user }
Client: stores the new pair and retries the original request
```

### Where the auto-refresh happens on the frontend

`frontend/app/_lib/api.ts` — the **response interceptor**:

```ts
if (status === 401 && refreshToken && !original._retry) {
  // call POST /auth/refresh once, get a new access token, retry the original.
}
```

The interceptor also prevents the "thundering herd" problem: many parallel
401s share **one** in-flight refresh request via the `refreshing` promise.

If refresh fails (refresh token also expired / revoked) we wipe storage and
bounce to `/login`.

---

## 4. FORGOT PASSWORD (the second part you said you don't get yet)

### Concept

* The user typed their email at `/forgot-password`.
* We generate a **random 64-char token** and save it on the user along with
  an expiry (30 minutes).
* We email them a link `/reset-password?token=<theToken>`.
* The user clicks the link, types a new password, and submits.
* We look up a user where `resetToken === token AND resetTokenExpiry > now`.
* If found, we hash the new password and clear the reset fields. We also
  clear `refreshToken` so they have to log in fresh.

### Why a random token (not a JWT)

A simple random token is enough — we only check the database. We do NOT
sign it because we already use the DB lookup as proof of validity. Random
tokens are also short and friendly to put in URLs.

### Why we always answer "If that email exists, we sent a link"

To prevent **email enumeration**. If we said "no such user" an attacker
could harvest valid emails. So our `auth.service.ts → forgotPassword`
returns the same message regardless of whether the user exists.

### How emails are sent

`mail.service.ts` wraps Nodemailer. It reads SMTP settings from `.env`. If
`SMTP_USER` is empty (exam machine without internet) the message is just
written to the console — the rest of the flow still works.

For Gmail, follow the instructions in `.env` to make an "App Password"
(NOT your real Gmail password). Paste it into `SMTP_PASSWORD` and you're done.

---

## 5. ROLE-BASED AUTHORIZATION (the third part you said you don't get yet)

### The roles

Defined in `prisma/schema.prisma`:

```prisma
enum Role { ADMIN  USER }
```

Both at the **database level** (Postgres rejects unknown values) and at the
**code level** (TypeScript autocompletes them).

### How a route is locked to a role

```ts
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')                     // <— metadata
@Delete(':id')
remove(...)
```

* `@Roles('ADMIN')` just attaches the string `'ADMIN'` to the route handler.
* `RolesGuard` later reads that metadata using `Reflector` and compares it
  to `req.user.role`.

To allow **multiple roles**, pass them all: `@Roles('ADMIN', 'MANAGER')`.

### Who can become ADMIN

* Only the seeded admin starts with `role = ADMIN`.
* `/auth/register` IGNORES any `role` in the body and always creates `USER`.
* Only an existing ADMIN can `POST /users` or `PUT /users/:id` with a
  different role (the controller is `@Roles('ADMIN')`).

This makes "only admin can assign roles" enforced **end to end**.

### Owner-or-admin pattern (`post.service.ts`)

For "users can manage their own resource but admins can manage all" we
don't add another role — we just compare ids inside the service:

```ts
if (existing.authorId !== currentUser.userId && currentUser.role !== 'ADMIN') {
  throw new ForbiddenException('You can only edit your own posts');
}
```

---

## 6. Frontend mental model

`frontend/app/context/AuthContext.tsx` owns the session:

* On mount it reads `localStorage` and calls `/auth/profile` to validate.
* `login()` / `signup()` save the tokens via `tokenStore.set(...)`.
* `logout()` calls `/auth/logout` and clears storage.

Every other component does `const { user } = useAuth()` and reads `user.role`
to show/hide stuff (e.g. the **Users** sidebar item is hidden for non-admin).

Routes are protected client-side by the `DashboardLayout` which redirects to
`/login` if `user` is null. That's only a UX guard — the **real** security is
the backend guards on every endpoint.

---

## Where in the code does each "concept" live?

| Concept                  | File(s)                                                |
| ------------------------ | ------------------------------------------------------ |
| Hashed passwords         | `auth.service.ts → bcrypt.hash` / `user.service.ts`    |
| Passport JWT             | `jwt.strategy.ts` + `jwt-auth.guard.ts`                |
| Passport local           | `local.strategy.ts` + `local-auth.guard.ts`            |
| Access vs refresh secret | `constants.ts` (read from `.env`)                      |
| Issue tokens             | `auth.service.ts → issueTokens()`                      |
| Auto-refresh on 401      | `frontend/app/_lib/api.ts` response interceptor        |
| Logout (server)          | `auth.service.ts → logout()`  (`refreshToken = null`)  |
| Reset password (server)  | `auth.service.ts → forgotPassword/resetPassword`       |
| Mail sender              | `mail.service.ts` (Nodemailer)                         |
| Role decorator           | `roles.decorator.ts`                                   |
| Role guard               | `roles.guard.ts`                                       |
| Default role on signup   | `auth.service.ts → register` (Prisma default = `USER`) |
| Seeded admin             | `prisma/seed.ts`                                       |
