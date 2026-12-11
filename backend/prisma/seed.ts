/**
 * Development seed: an admin, a test customer and a couple of demo products.
 * Safe to run repeatedly. Override the default passwords with SEED_ADMIN_PASSWORD / SEED_USER_PASSWORD.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function upsertUser(email: string, name: string, role: 'admin' | 'user', password: string) {
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name, role, password: await bcrypt.hash(password, 12) },
  });
  console.log(`✔ ${role}: ${email}`);
}

async function main() {
  if (process.env.NODE_ENV === 'production' && !process.env.SEED_ADMIN_PASSWORD) {
    throw new Error('Refusing to seed default passwords in production. Set SEED_ADMIN_PASSWORD.');
  }

  await upsertUser('admin@blejta.local', 'Admin User', 'admin', process.env.SEED_ADMIN_PASSWORD ?? 'admin123');
  await upsertUser('user@example.com', 'Test User', 'user', process.env.SEED_USER_PASSWORD ?? 'user1234');

  if ((await prisma.product.count()) === 0) {
    await prisma.product.createMany({
      data: [
        {
          name: 'Wireless Earbuds',
          price: 19.99,
          description: 'High-quality earbuds for tech lovers',
          images: ['/placeholder.svg'],
        },
        {
          name: 'Classic T-Shirt',
          price: 12.5,
          description: '100% cotton, everyday fit',
          images: ['/placeholder.svg'],
          productType: 'CLOTHING',
          availableSizes: ['S', 'M', 'L', 'XL'],
          availableColors: ['Black', 'White'],
        },
      ],
    });
    console.log('✔ demo products');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
