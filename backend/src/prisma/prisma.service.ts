import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

/**
 * Supabase's copy-paste URI ends in `?sslmode=require`. node-postgres maps
 * that to `verify-full`, which wins over the explicit `ssl` option and fails
 * with "self-signed certificate in certificate chain". Drop it and let the
 * pool configure TLS explicitly instead.
 */
function normalizeDatabaseUrl(rawUrl: string): string {
  if (!rawUrl) {
    return rawUrl;
  }

  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('uselibpqcompat');
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function requiresSsl(rawUrl: string): boolean {
  return (
    /[?&]sslmode=(require|verify-ca|verify-full)/i.test(rawUrl) ||
    /supabase\.(co|com)|neon\.tech|amazonaws\.com|railway\.app|render\.com/i.test(
      rawUrl,
    )
  );
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly databaseUrl: string;

  constructor() {
    const rawUrl = process.env.DATABASE_URL ?? '';
    const databaseUrl = normalizeDatabaseUrl(rawUrl);

    const poolConfig: pg.PoolConfig = {
      connectionString: databaseUrl,
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
    };

    if (requiresSsl(rawUrl)) {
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

    this.databaseUrl = databaseUrl;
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
