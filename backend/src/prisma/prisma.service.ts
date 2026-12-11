import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString: config.getOrThrow<string>('DATABASE_URL'),
        // Each serverless instance opens its own pool, so keep it small on Vercel;
        // Supabase's pooler multiplexes these onto real database connections.
        max: Number(config.get('DB_POOL_MAX', process.env.VERCEL ? 3 : 10)),
        idleTimeoutMillis: 10_000,
      }),
      log: ['error', 'warn'],
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
