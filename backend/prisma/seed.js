import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import bcrypt from 'bcrypt';

function normalizeDatabaseUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('uselibpqcompat');
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function requiresSsl(rawUrl) {
  return (
    /[?&]sslmode=(require|verify-ca|verify-full)/i.test(rawUrl) ||
    /supabase\.(co|com)|neon\.tech|amazonaws\.com|railway\.app|render\.com/i.test(
      rawUrl,
    )
  );
}

const rawUrl = process.env.DATABASE_URL;
if (!rawUrl) {
  throw new Error(
    'DATABASE_URL is not set. Copy .env.example to .env and fill it in.',
  );
}

const pool = new pg.Pool({
  connectionString: normalizeDatabaseUrl(rawUrl),
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 30_000,
  ...(requiresSsl(rawUrl) && { ssl: { rejectUnauthorized: false } }),
});

const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@eventbooking.com';
const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

const daysFromNow = (days, hour = 19) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const events = [
  {
    eventCode: 'EVT001',
    name: 'Summer Music Festival',
    description:
      'An open-air evening of live music, food trucks and fireworks.',
    venue: 'Central Park Arena',
    category: 'CONCERT',
    dateTime: daysFromNow(14),
    ticketPrice: 1500,
    seatsAvailable: 250,
  },
  {
    eventCode: 'EVT002',
    name: 'Full-Stack Developers Conference',
    description:
      'Two days of talks and workshops on modern web engineering.',
    venue: 'Convention Centre',
    category: 'CONFERENCE',
    dateTime: daysFromNow(21, 9),
    ticketPrice: 2500,
    seatsAvailable: 120,
  },
  {
    eventCode: 'EVT003',
    name: 'City Derby: Finals',
    description: 'The season decider between the two local rivals.',
    venue: 'National Stadium',
    category: 'SPORTS',
    dateTime: daysFromNow(30),
    ticketPrice: 800,
    seatsAvailable: 500,
  },
  {
    eventCode: 'EVT004',
    name: 'The Last Act',
    description: 'A critically acclaimed contemporary theatre production.',
    venue: 'Grand Theatre',
    category: 'THEATRE',
    dateTime: daysFromNow(10),
    ticketPrice: 1200,
    seatsAvailable: 80,
  },
  {
    eventCode: 'EVT005',
    name: 'Startup Pitch Night',
    description: 'Ten founders pitch to investors and the community.',
    venue: 'Innovation Hub',
    category: 'OTHER',
    dateTime: daysFromNow(7),
    ticketPrice: 300,
    seatsAvailable: 60,
  },
];

async function main() {
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN', name: 'Admin' },
    create: {
      email: adminEmail,
      password: hashedPassword,
      name: 'Admin',
      role: 'ADMIN',
    },
  });

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: event,
      create: event,
    });
  }

  console.log(`Admin account: ${adminEmail}`);
  console.log(`Admin password: ${adminPassword}`);
  console.log(`Seeded ${events.length} events.`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
