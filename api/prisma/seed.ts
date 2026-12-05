import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // ------------------------------------------------------------------
  // Genres  (at least 4 required)
  // ------------------------------------------------------------------
  const [fiction, nonFiction, scifi, mystery, biography] =
    await Promise.all([
      prisma.genre.upsert({
        where: { name: 'Fiction' },
        update: {},
        create: { name: 'Fiction' },
      }),
      prisma.genre.upsert({
        where: { name: 'Non-Fiction' },
        update: {},
        create: { name: 'Non-Fiction' },
      }),
      prisma.genre.upsert({
        where: { name: 'Science Fiction' },
        update: {},
        create: { name: 'Science Fiction' },
      }),
      prisma.genre.upsert({
        where: { name: 'Mystery' },
        update: {},
        create: { name: 'Mystery' },
      }),
      prisma.genre.upsert({
        where: { name: 'Biography' },
        update: {},
        create: { name: 'Biography' },
      }),
    ]);

  console.log('✅ Genres seeded:', { fiction, nonFiction, scifi, mystery, biography });

  // ------------------------------------------------------------------
  // Books  (at least 15 required, spread across genres)
  // ------------------------------------------------------------------
  const books = [
    // Fiction (4 books)
    {
      title: 'To Kill a Mockingbird',
      author: 'Harper Lee',
      isbn: '978-0-06-112008-4',
      publishedYear: 1960,
      genreId: fiction.id,
    },
    {
      title: 'The Great Gatsby',
      author: 'F. Scott Fitzgerald',
      isbn: '978-0-7432-7356-5',
      publishedYear: 1925,
      genreId: fiction.id,
    },
    {
      title: 'Pride and Prejudice',
      author: 'Jane Austen',
      isbn: '978-0-14-143951-8',
      publishedYear: 1813,
      genreId: fiction.id,
    },
    {
      title: '1984',
      author: 'George Orwell',
      isbn: '978-0-451-52493-5',
      publishedYear: 1949,
      genreId: fiction.id,
    },
    // Non-Fiction (3 books)
    {
      title: 'Sapiens: A Brief History of Humankind',
      author: 'Yuval Noah Harari',
      isbn: '978-0-06-231609-7',
      publishedYear: 2011,
      genreId: nonFiction.id,
    },
    {
      title: 'Educated',
      author: 'Tara Westover',
      isbn: '978-0-399-59050-4',
      publishedYear: 2018,
      genreId: nonFiction.id,
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      isbn: '978-0-7352-1129-2',
      publishedYear: 2018,
      genreId: nonFiction.id,
    },
    // Science Fiction (4 books)
    {
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '978-0-441-17271-9',
      publishedYear: 1965,
      genreId: scifi.id,
    },
    {
      title: "The Hitchhiker's Guide to the Galaxy",
      author: 'Douglas Adams',
      isbn: '978-0-345-39180-3',
      publishedYear: 1979,
      genreId: scifi.id,
    },
    {
      title: 'Ender\'s Game',
      author: 'Orson Scott Card',
      isbn: '978-0-8125-5070-0',
      publishedYear: 1985,
      genreId: scifi.id,
    },
    {
      title: 'Neuromancer',
      author: 'William Gibson',
      isbn: '978-0-441-56956-4',
      publishedYear: 1984,
      genreId: scifi.id,
    },
    // Mystery (2 books)
    {
      title: 'Gone Girl',
      author: 'Gillian Flynn',
      isbn: '978-0-307-58836-4',
      publishedYear: 2012,
      genreId: mystery.id,
    },
    {
      title: 'The Girl with the Dragon Tattoo',
      author: 'Stieg Larsson',
      isbn: '978-0-307-45454-1',
      publishedYear: 2005,
      genreId: mystery.id,
    },
    // Biography (2 books)
    {
      title: 'The Diary of a Young Girl',
      author: 'Anne Frank',
      isbn: '978-0-553-57712-1',
      publishedYear: 1947,
      genreId: biography.id,
    },
    {
      title: 'Steve Jobs',
      author: 'Walter Isaacson',
      isbn: '978-1-4516-4853-9',
      publishedYear: 2011,
      genreId: biography.id,
    },
    // Extra — Fiction bonus
    {
      title: 'The Catcher in the Rye',
      author: 'J.D. Salinger',
      isbn: '978-0-316-76948-0',
      publishedYear: 1951,
      genreId: fiction.id,
    },
  ];

  for (const book of books) {
    await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: {},
      create: book,
    });
  }

  console.log(`✅ ${books.length} Books seeded.`);

  // ------------------------------------------------------------------
  // Sample users
  // ------------------------------------------------------------------
  const hashedPassword = await bcrypt.hash('password123', 10);

  await prisma.user.upsert({
    where: { email: 'librarian@library.dev' },
    update: { password: hashedPassword },
    create: {
      email: 'librarian@library.dev',
      name: 'Alice Librarian',
      password: hashedPassword,
      role: 'LIBRARIAN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'patron@library.dev' },
    update: { password: hashedPassword },
    create: {
      email: 'patron@library.dev',
      name: 'Bob Patron',
      password: hashedPassword,
      role: 'PATRON',
    },
  });

  console.log('✅ Users seeded.');

  // ------------------------------------------------------------------
  // Study Spaces
  // ------------------------------------------------------------------
  const spaces = [
    {
      name: 'Quiet Study Room A',
      capacity: 2,
      description: 'Sound-insulated quiet room for individual or paired study.',
    },
    {
      name: 'Collaborative Pod 1',
      capacity: 4,
      description: 'Group pod equipped with whiteboard and HDMI display.',
    },
    {
      name: 'Collaborative Pod 2',
      capacity: 6,
      description: 'Large group table with power outlets and monitor.',
    },
    {
      name: 'Media & Research Lab',
      capacity: 8,
      description: 'Workstations and archival media equipment.',
    },
    {
      name: 'Reading Alcove B',
      capacity: 2,
      description: 'Daylit reading nook near the Fiction shelves.',
    },
  ];

  for (const space of spaces) {
    await prisma.space.upsert({
      where: { name: space.name },
      update: {},
      create: space,
    });
  }

  console.log(`✅ ${spaces.length} Spaces seeded.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
