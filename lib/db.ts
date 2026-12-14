import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

// Postgres (Neon) storage, used when DATABASE_URL is set (always on Vercel).
// Without it, lib/content.ts and lib/visits.ts fall back to files in .data/.

let client: NeonQueryFunction<false, false> | null = null;
let ready: Promise<void> | null = null;

export function hasDatabase() {
  return !!process.env.DATABASE_URL;
}

// Returns the query function, creating the tables on first use.
export async function db() {
  if (!client) client = neon(process.env.DATABASE_URL!);
  const sql = client;
  ready ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS site_content (
        key        text PRIMARY KEY,
        value      jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )`;
    await sql`
      CREATE TABLE IF NOT EXISTS visits (
        id       bigserial PRIMARY KEY,
        t        timestamptz NOT NULL,
        path     text NOT NULL,
        session  text NOT NULL,
        referrer text
      )`;
    await sql`CREATE INDEX IF NOT EXISTS visits_t_idx ON visits (t)`;
    await sql`
      CREATE TABLE IF NOT EXISTS rate_limits (
        key          text NOT NULL,
        window_start timestamptz NOT NULL,
        count        integer NOT NULL,
        PRIMARY KEY (key, window_start)
      )`;
  })().catch((err) => {
    ready = null; // try again next time
    throw err;
  });
  await ready;
  return sql;
}
