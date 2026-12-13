import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import bcrypt from 'bcrypt';

const rawUrl = process.env.DATABASE_URL;
if (!rawUrl) throw new Error('DATABASE_URL missing');

const normalize = (value) => {
  try {
    const parsed = new URL(value);
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('uselibpqcompat');
    return parsed.toString();
  } catch {
    return value;
  }
};

const pool = new pg.Pool({
  connectionString: normalize(rawUrl),
  ssl: /supabase\.(co|com)|render\.com|neon\.tech/i.test(rawUrl)
    ? { rejectUnauthorized: false }
    : undefined,
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const email = 'demo-admin@eventbooking.local';
const password = 'DemoAdmin123!';

await prisma.user.upsert({
  where: { email },
  update: {
    role: 'ADMIN',
    name: 'Demo Admin',
    password: await bcrypt.hash(password, 10),
  },
  create: {
    email,
    name: 'Demo Admin',
    password: await bcrypt.hash(password, 10),
    role: 'ADMIN',
  },
});

console.log('demo admin ready:', email);
await prisma.$disconnect();
