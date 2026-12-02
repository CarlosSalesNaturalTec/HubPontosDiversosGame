/**
 * Aplica as migrações SQL geradas pelo drizzle-kit (pasta drizzle/).
 * Executor próprio e mínimo para rodar como Cloud Run Job sem drizzle-kit.
 *   npm run db:migrate            (local, via tsx)
 *   node dist-scripts/migrate.mjs (produção, empacotado por esbuild)
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";

const dir = process.env.MIGRATIONS_DIR ?? join(process.cwd(), "drizzle");

async function main() {
  const sql = postgres(process.env.DATABASE_URL ?? "", { max: 1, onnotice: () => {} });
  try {
    await sql`create table if not exists _migrations (tag text primary key, applied_at timestamptz not null default now())`;
    const journal = JSON.parse(readFileSync(join(dir, "meta/_journal.json"), "utf8")) as {
      entries: { tag: string }[];
    };
    const done = new Set((await sql`select tag from _migrations`).map((r) => r.tag as string));
    for (const { tag } of journal.entries) {
      if (done.has(tag)) continue;
      const statements = readFileSync(join(dir, `${tag}.sql`), "utf8")
        .split("--> statement-breakpoint")
        .map((s) => s.trim())
        .filter(Boolean);
      await sql.begin(async (tx) => {
        for (const st of statements) await tx.unsafe(st);
        await tx`insert into _migrations (tag) values (${tag})`;
      });
      console.log(`✔ ${tag}`);
    }
    console.log("Migrações em dia.");
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
