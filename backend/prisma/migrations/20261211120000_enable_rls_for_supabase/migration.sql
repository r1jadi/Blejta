-- Supabase exposes tables in the `public` schema through its Data API (PostgREST) to the
-- `anon` and `authenticated` roles. This app only talks to the database through Prisma, so
-- nobody should be able to reach these tables through that API (User holds password hashes).
--
-- 1. Enable Row Level Security with no policies: the Data API then denies every request.
--    The table owner (the role Prisma connects as) is not subject to RLS, so the app is unaffected.
-- 2. On Supabase, also revoke the default grants. Skipped on plain PostgreSQL, where those roles
--    don't exist (local development, Docker).

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Cart" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format(
        'REVOKE ALL ON TABLE "User", "Product", "Cart", "Order", "_prisma_migrations" FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
    END IF;
  END LOOP;
END $$;
