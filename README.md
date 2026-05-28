# Fullstack RESTful Exam Template

Beginner-friendly NestJS + Next.js fullstack template designed to be modified
quickly during practical RESTful services exams.

```
App_Making_Guide/
├── backend/           NestJS 11 + Prisma 7 + PostgreSQL + Passport JWT
├── frontend/          Next.js 16 (App Router) + Tailwind v4 + Axios
└── docs/              Reading order:
                         1. FAST_EXAM_GUIDE.md
                         2. AUTHENTICATION.md
                         3. RELATIONSHIPS.md
                         4. STRUCTURE.md
```

---

## 1. First-time setup (do this once)

### 1.1 Backend

```bash
cd backend
npm install
# Edit .env (set DATABASE_URL to a real Postgres database)

# Apply schema to the DB (creates all tables). The migration name is yours.
npx prisma migrate dev --name init

# Insert the admin account + sample data:
npm run seed

# Start the API
npm run start:dev
# → http://localhost:3000
# → http://localhost:3000/api/docs   (Swagger)
```

### 1.2 Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:3005
```

### 1.3 Default accounts (from the seed)

| Email                | Password    | Role  |
| -------------------- | ----------- | ----- |
| admin@example.com    | Admin@12345 | ADMIN |
| user@example.com     | User@12345  | USER  |

---

## 2. Reading order

1. **`docs/FAST_EXAM_GUIDE.md`** — recipes for the most common exam tasks
   (rename an entity, add a field, add a new module, add a new page).
2. **`docs/AUTHENTICATION.md`** — every line of the auth code explained.
3. **`docs/RELATIONSHIPS.md`** — 1:1, 1:N and N:M with Prisma.
4. **`docs/STRUCTURE.md`** — what every folder is for.

---

## 3. The stack at a glance

| Concern                | Library / location                                      |
| ---------------------- | ------------------------------------------------------- |
| HTTP framework         | NestJS 11                                               |
| ORM                    | Prisma 7 (generated client at `src/generated/prisma`)   |
| DB                     | PostgreSQL                                              |
| Auth strategies        | Passport-Local + Passport-JWT (access + refresh)        |
| Validation             | class-validator + class-transformer                     |
| API docs               | `@nestjs/swagger` at `/api/docs`                        |
| Email                  | nodemailer (Gmail App-Password; logs to console if unset) |
| PDF                    | pdfkit (reports + tickets)                              |
| Frontend framework     | Next.js 16 App Router                                   |
| Styling                | Tailwind CSS v4                                         |
| HTTP client            | Axios (single instance, with interceptors)              |
| State                  | React Context (`AuthContext`)                           |

---

## 4. Endpoint map

| Method | Path                       | Who          | Purpose                            |
| ------ | -------------------------- | ------------ | ---------------------------------- |
| POST   | `/auth/register`           | public       | create USER account + return tokens |
| POST   | `/auth/login`              | public       | login → tokens                     |
| POST   | `/auth/logout`             | access       | clears refresh token in DB         |
| POST   | `/auth/refresh`            | refresh      | rotate token pair                  |
| POST   | `/auth/forgot-password`    | public       | email reset link                   |
| POST   | `/auth/reset-password`     | public       | apply new password                 |
| GET    | `/auth/profile`            | access       | current user payload               |
| GET    | `/users`                   | ADMIN        | list + search + pagination         |
| GET    | `/users/:id`               | any logged   | one user                           |
| POST   | `/users`                   | ADMIN        | create (can set role)              |
| PUT    | `/users/:id`               | ADMIN        | update (incl. role)                |
| DELETE | `/users/:id`               | ADMIN        | delete                             |
| GET    | `/products`                | any logged   | list (search + status + date filter) |
| GET    | `/products/stats`          | any logged   | dashboard counts                   |
| POST/PUT/DELETE | `/products[/:id]` | ADMIN     | CRUD                               |
| GET    | `/posts`                   | any logged   | list (search + status + author + date) |
| POST   | `/posts`                   | any logged   | create (authorId = current user)   |
| PUT    | `/posts/:id`               | owner/ADMIN  | update                             |
| DELETE | `/posts/:id`               | owner/ADMIN  | delete                             |
| GET    | `/categories`              | any logged   | list                               |
| POST/PUT/DELETE | `/categories[/:id]` | ADMIN  | CRUD                               |
| GET    | `/reports/dashboard`       | any logged   | stat cards                         |
| GET    | `/reports/between?from=&to=` | any logged | JSON report                        |
| GET    | `/reports/pdf?from=&to=`   | any logged   | downloads a PDF                    |
| GET    | `/reports/ticket/:id`      | any logged   | downloads a ticket PDF             |

---

## 5. Frontend page map

```
/                              → redirects to /login
/login                         public
/register                      public
/forgot-password               public
/reset-password?token=...      public
/dashboard                     auth          stats cards (overview)
/dashboard/products            auth          CRUD example
/dashboard/posts               auth          1:N + N:M example
/dashboard/categories          auth          simple CRUD
/dashboard/users               ADMIN         user management + role assignment
/dashboard/reports             auth          date range + PDF export
/dashboard/profile             auth          own profile
```
