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

  constructor() {
    // Parse connection string to check if it's a remote database
    const isRemoteDb = process.env.DATABASE_URL?.includes('supabase.co') || 
                       process.env.DATABASE_URL?.includes('amazonaws.com') ||
                       process.env.DATABASE_URL?.includes('railway.app');

    // Create PostgreSQL connection pool with SSL configuration for remote databases
    const poolConfig: any = {
      connectionString: process.env.DATABASE_URL,
    };

    // Add SSL config for remote databases
    if (isRemoteDb) {
      poolConfig.ssl = {
        rejectUnauthorized: false, // Accept self-signed certificates
      };
    }

    const pool = new pg.Pool(poolConfig);

    // Create Prisma adapter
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
