# FAST EXAM WORKFLOW

> Practical recipes for the most common modifications you will need to do.

---

## 0. The mental model

Every "system" in your exam (parking / hospital / hotel / library / school /
booking / event / inventory / etc.) is **the same code** with different names:

| Exam scenario       | Map to existing entity |
| ------------------- | ---------------------- |
| Parking management  | `Post` → `CarEntry`, `User` → owner |
| Hospital            | `Post` → `Appointment`, `User` → patient |
| Library             | `Post` → `BookLoan`, `Category` → genres |
| Hotel               | `Post` → `Reservation`, `User` → guest |
| Booking             | `Post` → `Booking`, `User` → customer |
| Inventory (no users) | `Product` is enough |
| School              | `Post` → `Enrollment`, `Category` → courses |
| Events              | `Post` → `Event`, `Category` → types |

So the template gives you **two CRUD recipes** to copy:

* **Independent** (`Product`) — no relations.
* **Related**   (`Post` + `Category`) — 1:N + N:M.

---

## 1. RENAME `Product` → `Car` (or anything else)

When the exam says "Build a CRUD for Cars".

### Backend

1. Open `backend/prisma/schema.prisma` and **rename** `model Product` → `model Car`.
   Change the fields if needed.
2. Run

   ```bash
   npx prisma migrate dev --name rename_product_to_car
   ```
3. **Duplicate** `backend/src/product/` to `backend/src/car/`:

   ```bash
   cp -r backend/src/product backend/src/car
   ```
4. Inside `src/car/`:
   * **find/replace** "Product" → "Car" and "product" → "car" in every file.
   * Rename files `product.*.ts` → `car.*.ts`.
5. Register the module in `src/app.module.ts`:

   ```ts
   import { CarModule } from './car/car.module';
   imports: [ ..., CarModule ],
   ```

That's it. The whole CRUD with pagination, search, date filter and stats now
exists at `/cars`.

### Frontend

1. Duplicate `frontend/app/dashboard/products/` → `frontend/app/dashboard/cars/`.
2. Inside `cars/page.tsx`, find/replace `"/products"` → `"/cars"`, `Product` →
   `Car`. Adjust fields and columns.
3. Add a menu item in `frontend/app/_components/Sidebar.tsx`:

   ```ts
   { href: "/dashboard/cars", label: "Cars", icon: "🚗" },
   ```

---

## 2. ADD A NEW FIELD to an entity

Example: add `color` to `Product`.

1. `backend/prisma/schema.prisma`:

   ```prisma
   model Product {
     ...
     color  String?
   }
   ```
2. `npx prisma migrate dev --name product_add_color`
3. Add `color?` to `CreateProductDto` and `UpdateProductDto`:

   ```ts
   @ApiProperty({ required: false }) @IsOptional() @IsString() color?: string;
   ```
4. Frontend: add a column and a form input in `dashboard/products/page.tsx`.

(No need to touch the service or controller — they spread the DTO.)

---

## 3. ADD A 1:N RELATION (e.g. CarEntry belongs to Parking)

The `Post -> User` example in this template **is** the 1:N pattern. To repeat
it for "CarEntry belongs to Parking":

```prisma
model Parking {
  id        Int        @id @default(autoincrement())
  name      String
  capacity  Int
  entries   CarEntry[]
}

model CarEntry {
  id          Int      @id @default(autoincrement())
  plateNumber String
  entryTime   DateTime @default(now())
  exitTime    DateTime?
  amount      Float    @default(0)
  status      String   @default("IN")

  parking     Parking  @relation(fields: [parkingId], references: [id])
  parkingId   Int
}
```

Then in the service:

```ts
this.prisma.carEntry.create({
  data: {
    plateNumber: dto.plateNumber,
    parking: { connect: { id: dto.parkingId } },
  },
});
```

---

## 4. ADD A N:M RELATION (e.g. Student ↔ Course)

Look at `Post` ↔ `Category` in this project. To repeat for Students/Courses:

```prisma
model Student {
  id      Int      @id @default(autoincrement())
  name    String
  courses Course[]
}
model Course {
  id       Int       @id @default(autoincrement())
  title    String
  students Student[]
}
```

In the service, to connect courses to a student:

```ts
this.prisma.student.update({
  where: { id },
  data: { courses: { set: courseIds.map((cid) => ({ id: cid })) } },
});
```

---

## 5. PROTECT A ROUTE

* Any logged-in user:

  ```ts
  @UseGuards(JwtAuthGuard)
  ```
* Only ADMIN:

  ```ts
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  ```
* Owner OR admin (post pattern): keep the route open with `JwtAuthGuard` only,
  then inside the service compare `entity.authorId === currentUser.userId ||
  currentUser.role === 'ADMIN'` and throw `ForbiddenException` if not allowed.
  See `post.service.ts → update()` for a working example.

---

## 6. CALCULATIONS (parking fee / total bill / etc.)

Do the math **inside the service** before saving. Examples:

```ts
// Parking fee = (exit - entry) hours * rate
const hours = (exitTime.getTime() - entryTime.getTime()) / 3_600_000;
const amount = Math.ceil(hours) * 500; // 500 / hour
```

```ts
// Invoice total = sum of line items * (1 + vat)
const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
const total = subtotal * 1.18;
```

Save `amount` / `total` on the row, then it shows in the report and PDF.

---

## 7. PDF TICKET / INVOICE

`backend/src/reports/reports.service.ts` already contains a working
`ticketPdf(postId)` method using pdfkit. To customise it just edit the
`doc.text(...)` lines. The controller serves it at `GET /reports/ticket/:id`.

The frontend Posts page has a "PDF" action that calls this endpoint and
triggers a browser download.

---

## 8. STATUS BADGES (paid / unpaid, IN / OUT, available / booked, ...)

Already implemented for Products and Posts. Just change the strings:

```tsx
{r.status === "PAID" ? <span className="bg-green-100 text-green-700 ...">PAID</span> : ...}
```

---

## 9. DATE FILTER BETWEEN TWO DATES

* Backend (Prisma):

  ```ts
  where: { createdAt: { gte: new Date(from), lte: new Date(to) } }
  ```
* Already supported by:
  * `GET /products?fromDate=&toDate=`
  * `GET /posts?fromDate=&toDate=`
  * `GET /reports/between?from=&to=`

---

## 10. DASHBOARD STATS (counts + totals)

Pattern is in `reports.service.ts → dashboard()`:

```ts
const [users, products] = await Promise.all([
  this.prisma.user.count(),
  this.prisma.product.count(),
]);
const sum = await this.prisma.post.aggregate({ _sum: { amount: true } });
```

Add another count, redeploy frontend `StatCard`. Done.

---

## 11. SEND AN EMAIL (notification / ticket sent)

Inject `MailService` into any service:

```ts
constructor(private mail: MailService) {}
await this.mail.send(user.email, 'Hello', '<h1>Hi there</h1>');
```

If `SMTP_USER` is empty in `.env`, the mail is just printed to the console
(perfect when the exam machine has no Gmail set up).

---

## 12. SEARCH / PAGINATION

Already implemented on `/products`, `/posts` and `/users`. To add it to a new
resource, copy `findAll()` from `product.service.ts`. Three things vary:

* `where.OR` array — which fields to search on (`name`, `email`, `title`...)
* `orderBy` — usually `{ createdAt: 'desc' }`
* `select` — only on User to hide `password`

---

## 13. SEEDING NEW DATA

`backend/prisma/seed.ts` is your script. Add `await prisma.car.createMany(...)`
or similar at the bottom and run `npm run seed`.

---

## 14. SWAGGER

Visit **http://localhost:3000/api/docs**. Click "Authorize" once with the
access token (after a login through `/auth/login` in Swagger itself) and you
can test EVERY protected endpoint from the browser — no Postman needed.

---

## EXAM CHECKLIST (when you sit down)

1. Read the question and write down:
   * What entities? (e.g. Parking, CarEntry)
   * Which relations? (1:N → CarEntry belongs to Parking)
   * Who can do what? (USER vs ADMIN)
   * Any calculation? (fee = hours × rate)
   * Any report / PDF / email?
2. **Schema first**: edit `schema.prisma`, run `migrate dev`.
3. **Duplicate** the closest module (`product/` for independent or `post/` for
   relational). Rename inside the folder.
4. Register the new module in `app.module.ts`.
5. Add guards/roles on each endpoint per the question.
6. Frontend: duplicate the matching `dashboard/<feature>/page.tsx` and adjust.
7. Add menu item in `Sidebar.tsx`.
8. Test in Swagger or the dashboard.
9. Hit the time budget — leave 10 min for the PDF/email if asked.
