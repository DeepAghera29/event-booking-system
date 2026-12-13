import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly databaseUrl = process.env.DATABASE_URL ?? '';

  constructor() {
    const databaseUrl = process.env.DATABASE_URL ?? '';

    // Managed/production Postgres providers require TLS. Supabase's pooler
    // lives on *.pooler.supabase.com, so match both .co and .com hostnames.
    const requiresSsl =
      /[?&]sslmode=(require|verify-ca|verify-full)/i.test(databaseUrl) ||
      /supabase\.(co|com)|neon\.tech|amazonaws\.com|railway\.app|render\.com/i.test(
        databaseUrl,
      );

    const poolConfig: pg.PoolConfig = {
      connectionString: databaseUrl,
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
    };

    if (requiresSsl) {
      poolConfig.ssl = {
        rejectUnauthorized: false, // Accept Supabase's certificate chain
      };
    }

    const pool = new pg.Pool(poolConfig);
    const adapter = new PrismaPg(pool);

    super({
      adapter,
      log: [
        { level: 'query', emit: 'event' },
        { level: 'error', emit: 'stdout' },
        { level: 'warn', emit: 'stdout' },
      ],
    });
  }

  async onModuleInit() {
    // Supabase direct connections (db.<ref>.supabase.co) are IPv6-only.
    // Most hosts, including Render, have no outbound IPv6 and fail with
    // ENETUNREACH. The Supavisor pooler is reachable over IPv4.
    if (/@db\.[a-z0-9]+\.supabase\.co[:/]/i.test(this.databaseUrl)) {
      this.logger.warn(
        'DATABASE_URL points at a direct Supabase host (IPv6-only). ' +
          'Use the Supavisor pooler string instead, e.g. ' +
          'postgresql://postgres.<project-ref>:<password>@aws-1-<region>.pooler.supabase.com:6543/postgres',
      );
    }

    await this.$connect();
    this.logger.log('Database connection established');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Database connection closed');
  }

  async cleanDatabase() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Cannot clean database in production!');
    }

    // Clean database in reverse order of foreign key constraints
    await this.$transaction([
      this.booking.deleteMany(),
      this.event.deleteMany(),
      this.user.deleteMany(),
    ]);
  }
}
