import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * The Prisma CLI (migrate, db seed, studio) connects with DIRECT_URL when it is set.
 * On Supabase the app's DATABASE_URL goes through the transaction pooler (port 6543), which
 * can't run migrations, so DIRECT_URL should be the session pooler / direct connection (port 5432).
 * Locally and in Docker one URL serves both, so DIRECT_URL can be left unset.
 */
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // `prisma generate` doesn't connect, so a missing URL is fine at install/build time.
  ...(url && { datasource: { url } }),
});
