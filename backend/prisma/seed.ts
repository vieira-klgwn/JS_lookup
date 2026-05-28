// ============================================================================
// PRISMA SEED — creates an ADMIN account + some sample data so the app is
// usable right after `npm run seed`. Edit ADMIN_* in .env to change creds.
// ============================================================================
// Run with:   npm run seed
// ============================================================================
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  // ---------- ADMIN ----------------------------------------------------
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const firstName = process.env.ADMIN_FIRST_NAME || 'Super';
  const lastName = process.env.ADMIN_LAST_NAME || 'Admin';

  const hash = await bcrypt.hash(password, 10);

  // upsert = update if exists, otherwise create. Lets us run seed many times.
  const admin = await prisma.user.upsert({
    where: { email },
    update: { password: hash, role: 'ADMIN' },
    create: { email, firstName, lastName, password: hash, role: 'ADMIN' },
  });
  console.log(`Admin ready -> ${admin.email} / ${password}`);

  // ---------- DEMO USER ------------------------------------------------
  const userPass = await bcrypt.hash('User@12345', 10);
  const demoUser = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      firstName: 'Demo',
      lastName: 'User',
      password: userPass,
      role: 'USER',
    },
  });
  console.log(`Demo user -> ${demoUser.email} / User@12345`);

  // ---------- CATEGORIES (N:M targets) ---------------------------------
  const categoryNames = ['News', 'Tech', 'Sports', 'Music'];
  for (const name of categoryNames) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  const allCats = await prisma.category.findMany();

  // ---------- POSTS (1:N to demoUser, N:M to categories) ---------------
  await prisma.post.create({
    data: {
      title: 'Welcome',
      content: 'This is your first post.',
      status: 'PUBLISHED',
      amount: 100,
      authorId: demoUser.id,
      categories: { connect: [{ id: allCats[0].id }, { id: allCats[1].id }] },
    },
  });

  // ---------- PRODUCTS -------------------------------------------------
  const productCount = await prisma.product.count();
  if (productCount === 0) {
    await prisma.product.createMany({
      data: [
        { name: 'Notebook', description: 'A4 lined', price: 1500, quantity: 50, status: 'ACTIVE' },
        { name: 'Pen', description: 'Blue ink', price: 200, quantity: 200, status: 'ACTIVE' },
        { name: 'Backpack', description: 'School backpack', price: 12000, quantity: 0, status: 'OUT_OF_STOCK' },
      ],
    });
    console.log('Sample products inserted');
  }

  console.log('Seed finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
