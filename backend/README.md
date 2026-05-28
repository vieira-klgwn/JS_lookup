# Backend — NestJS + Prisma 7 + PostgreSQL + Passport JWT

Beginner-friendly exam template. See `../docs/` for the full guides.

## Quick start

```bash
npm install
cp .env .env        # already created; edit DATABASE_URL if needed
npx prisma migrate dev --name init
npm run seed
npm run start:dev
```

* API   → http://localhost:3000
* Docs  → http://localhost:3000/api/docs   (Swagger)

## Default accounts (from the seed)

```
admin@example.com / Admin@12345   (ADMIN)
user@example.com  / User@12345    (USER)
```

## Scripts

```
npm run start:dev     watch mode
npm run build         compile to dist/
npm run seed          insert admin + demo data
npm run prisma:migrate   shortcut for `prisma migrate dev`
npm run prisma:reset     ⚠️ wipes the DB and re-applies everything
npm run prisma:generate  regenerate the Prisma client
```

## Reading order

1. [`docs/FAST_EXAM_GUIDE.md`](../docs/FAST_EXAM_GUIDE.md)
2. [`docs/AUTHENTICATION.md`](../docs/AUTHENTICATION.md)
3. [`docs/RELATIONSHIPS.md`](../docs/RELATIONSHIPS.md)
4. [`docs/STRUCTURE.md`](../docs/STRUCTURE.md)
