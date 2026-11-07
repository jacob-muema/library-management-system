# Library Management System

A NestJS + Prisma + PostgreSQL API for managing a book catalog with users, genres, and reviews.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Database Setup](#database-setup)
- [Running the Seed](#running-the-seed)
- [Schema Decisions](#schema-decisions)
- [Stretch Goals](#stretch-goals)

---

## Tech Stack

| Layer    | Technology              |
|----------|-------------------------|
| Runtime  | Node.js (TypeScript)    |
| Framework| NestJS                  |
| ORM      | Prisma                  |
| Database | PostgreSQL (hosted)     |

---

## Getting Started

```bash
# 1. Install dependencies
cd api
npm install

# 2. Configure environment
cp .env.example .env
#    → Edit .env and set your DATABASE_URL

# 3. Apply migrations
npx prisma migrate dev --name init

# 4. Seed the database
npx prisma db seed

# 5. Start the API
npm run start:dev
```

---

## Database Setup

Create a PostgreSQL database on your hosting provider (e.g., Supabase, Railway, Neon) and paste the connection string into `api/.env`:

```
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/library_db?schema=public"
```

> ⚠️ **Never commit** your real `.env` file. Only `.env.example` (with placeholder values) is committed.

---

## Running the Seed

The seed script (`api/prisma/seed.ts`) inserts:

| Entity | Count |
|--------|-------|
| Genres | 5 (Fiction, Non-Fiction, Science Fiction, Mystery, Biography) |
| Books  | 16 (distributed across all genres) |
| Users  | 2 (one LIBRARIAN, one PATRON) |

```bash
cd api
npx prisma db seed
```

---

## Schema Decisions

### Why does `Book` reference `Genre` via a `genreId` foreign key rather than embedding genre data?

**Normalization avoids data duplication.**
In a relational model, storing genre information (name, description, metadata) inside every `Book` row would repeat the same data hundreds or thousands of times as the catalog grows. By giving `Genre` its own table and having `Book` hold only a `genreId` foreign key, each genre is stored exactly once and every book simply points to it.

**Consistency is automatic.**
If a genre name needs to change (e.g. "Sci-Fi" → "Science Fiction"), you update a single `Genre` row and every book that references it instantly reflects the new name—no bulk-update of book rows required.

**Querying is flexible and efficient.**
A foreign-key relation lets Prisma (and PostgreSQL) join `Book ↔ Genre` in a single query with an index on `genreId`. It also makes it straightforward to list *all books in a genre*, count books per genre, or filter by genre in any combination.

**Referential integrity is enforced at the database level.**
PostgreSQL's foreign-key constraint guarantees you can never create a book with a `genreId` that doesn't exist in the `Genre` table, preventing orphaned records without any application-layer guard.

**Compare with document-database embedding:**
In a document store (e.g., MongoDB) you might embed `{ genre: "Fiction" }` directly in the book document. That works well when you always fetch genre and book together and never query genres independently. Here, however, genres are first-class entities (they can be listed, browsed, and eventually extended with descriptions or images), so a separate collection/table—and a reference—is the right choice in both relational *and* document models.

---

## Stretch Goals

### Review Model

A `Review` model has been added to `schema.prisma`:

```prisma
model Review {
  id        Int      @id @default(autoincrement())
  rating    Int      // 1–5 stars
  comment   String?
  createdAt DateTime @default(now())

  bookId Int
  book   Book @relation(fields: [bookId], references: [id])

  userId Int
  user   User @relation(fields: [userId], references: [id])

  @@unique([bookId, userId]) // one review per user per book
}
```

### Prisma vs. Document Database — One Key Difference

The most striking difference when modeling in Prisma (relational) versus a document database like MongoDB is **how you handle one-to-many relationships**.

In MongoDB you have a genuine choice: embed the related data as a nested array inside the parent document, or store a reference (ObjectId) and join at query time. Embedding is often the default because Mongo is designed to return a whole document atomically.

In Prisma/PostgreSQL there is *no* embed option—every relation is a foreign key to another table. This forces you to think up front about which entities deserve their own table (and therefore their own lifecycle), and it means every "include" in a Prisma query translates to a SQL JOIN. The trade-off is that you gain strong referential integrity and avoid update anomalies; the cost is that deeply nested reads can produce multiple JOINs that you need to watch for N+1 issues.
