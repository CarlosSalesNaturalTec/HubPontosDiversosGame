import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Em Cloud Run, DATABASE_URL vem do Secret Manager e aponta para o socket
// do conector Cloud SQL (/cloudsql/PROJETO:REGIAO:INSTANCIA).
const globalForDb = globalThis as unknown as { sql?: ReturnType<typeof postgres> };

const client =
  globalForDb.sql ??
  postgres(process.env.DATABASE_URL ?? "", { max: 10, idle_timeout: 20, prepare: false });

if (process.env.NODE_ENV !== "production") globalForDb.sql = client;

export const db = drizzle(client, { schema });
