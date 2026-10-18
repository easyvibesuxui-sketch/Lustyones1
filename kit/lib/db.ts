import "server-only";
import postgres from "postgres";
import { migrations } from "./migrations";

// One connection pool per server process. In development Next reloads modules on every edit,
// so the pool is kept on globalThis instead of being opened again each time.
const g = globalThis as unknown as { sql?: postgres.Sql; migrated?: Promise<void> };

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");
  return postgres(url, {
    max: Number(process.env.DATABASE_POOL ?? 10),
    // Managed databases (DigitalOcean, etc.) require TLS; a local one usually doesn't offer it.
    ssl: /sslmode=require|sslmode=verify/.test(url) ? "require" : undefined,
    transform: { undefined: null },
    onnotice: () => {},
  });
}

export const sql = (g.sql ??= connect());

// Brings the database schema up to date. Each migration runs once, in order, inside a transaction,
// and an advisory lock stops two server instances from running them at the same time.
export function migrate() {
  return (g.migrated ??= (async () => {
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(4242)`;
      await tx`create table if not exists schema_migrations (id int primary key, applied_at timestamptz not null default now())`;
      const done = new Set((await tx<{ id: number }[]>`select id from schema_migrations`).map((r) => r.id));
      for (const [i, step] of migrations.entries()) {
        if (done.has(i + 1)) continue;
        await tx.unsafe(step);
        await tx`insert into schema_migrations (id) values (${i + 1})`;
      }
    });
  })());
}
