# Prisma Relationships — Simple Explanations

A relationship is just a column (or join table) that says "this row belongs
with that row". Prisma gives you three flavours:

```
1:1   one user has one profile
1:N   one user has many posts
N:M   many posts have many categories
```

This template has working examples of every type.

---

## 1:N — One-to-Many (User → Posts)

> Read: "**one** User has **many** Posts. **Each** Post has **one** Author."

### Schema

```prisma
model User {
  id     Int    @id @default(autoincrement())
  email  String @unique
  posts  Post[]                                          // back-reference
}

model Post {
  id        Int      @id @default(autoincrement())
  title     String
  author    User     @relation(fields: [authorId], references: [id])
  authorId  Int                                          // FK column in DB
}
```

* The **child** (`Post`) holds the FK (`authorId`).
* The **parent** (`User`) gets a virtual array (`posts: Post[]`) so you can do
  `prisma.user.findUnique({ ..., include: { posts: true } })`.

### Creating a Post linked to a User

```ts
this.prisma.post.create({
  data: {
    title: 'Hello',
    content: 'World',
    author: { connect: { id: authorId } },   // <-- 1:N attach by id
  },
});
```

### Listing posts with their author

```ts
this.prisma.post.findMany({
  include: {
    author: { select: { id: true, email: true, firstName: true } },
  },
});
```

### Rename it to YOUR scenario

| Generic    | Parking system | Hospital system | Hotel system |
| ---------- | -------------- | --------------- | ------------ |
| `User`     | `Parking`      | `Doctor`        | `Room`       |
| `Post`     | `CarEntry`     | `Appointment`   | `Reservation` |
| `authorId` | `parkingId`    | `doctorId`      | `roomId`     |

---

## N:M — Many-to-Many (Post ↔ Category)

> Read: "a Post can have many Categories AND a Category can have many Posts."

### Schema (Prisma's "implicit" N:M — easiest)

```prisma
model Post {
  id          Int        @id @default(autoincrement())
  title       String
  categories  Category[]                  // many cats per post
}

model Category {
  id     Int     @id @default(autoincrement())
  name   String  @unique
  posts  Post[]                           // many posts per cat
}
```

Prisma creates a hidden join table `_CategoryToPost` automatically. You do
NOT have to write it.

### Creating a Post with categories already attached

```ts
this.prisma.post.create({
  data: {
    title: 'Hello',
    content: 'World',
    author: { connect: { id: authorId } },
    categories: {                          // <-- N:M
      connect: [{ id: 1 }, { id: 2 }],
    },
  },
});
```

### Updating the list of categories of a post

```ts
this.prisma.post.update({
  where: { id: postId },
  data: {
    categories: {
      set: newCategoryIds.map((id) => ({ id })),   // REPLACES the list
    },
  },
});
```

> Difference between `connect` and `set`:
> * `connect` — ADD a relation (keeps the existing ones).
> * `set` — REPLACE all relations with this list.
> * `disconnect` — remove specific ones.

### Listing posts with their categories

```ts
this.prisma.post.findMany({
  include: { categories: true },
});
```

---

## 1:1 — One-to-One (rare, but easy)

```prisma
model User {
  id       Int      @id @default(autoincrement())
  profile  Profile?
}

model Profile {
  id     Int   @id @default(autoincrement())
  bio    String
  user   User  @relation(fields: [userId], references: [id])
  userId Int   @unique             // unique makes it 1:1
}
```

The key is `userId Int @unique`. Without `@unique` it would be 1:N. With
`@unique` Postgres only allows ONE Profile row per user → it's 1:1.

---

## Cascade deletes — useful for the exam

```prisma
author    User  @relation(fields: [authorId], references: [id], onDelete: Cascade)
```

`onDelete: Cascade` means **deleting a User automatically deletes their
Posts**. Very handy when the exam says "if a user is deleted, all their
records should be deleted".

Other options:

* `onDelete: SetNull`    — sets the FK to NULL (requires `authorId Int?`).
* `onDelete: Restrict`   — refuses to delete the user if posts exist.

---

## How the template uses each pattern

| Where               | Pattern | What                            |
| ------------------- | ------- | ------------------------------- |
| `User`     ↔ `Post` | 1:N     | a user owns many posts          |
| `Post`     ↔ `Category` | N:M | posts can have many categories |

All this is visible at runtime on the `/dashboard/posts` page where each row
shows the author + a coloured chip per category.

---

## Quick patterns to remember during the exam

```ts
// link existing parent
parent: { connect: { id: parentId } }

// create both at once
parent: { create: { name: 'New parent' } }

// N:M attach list
relatives: { connect: ids.map(id => ({ id })) }

// N:M replace list (typical for updates)
relatives: { set: ids.map(id => ({ id })) }

// return related rows when fetching
findMany({ include: { parent: true, relatives: true } })

// only return SOME related fields
findMany({ include: { parent: { select: { id: true, name: true } } } })
```
