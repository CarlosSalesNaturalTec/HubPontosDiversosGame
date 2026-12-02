import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  businessUnit,
  contentVersion,
  need,
  needSolution,
  profile,
  setting,
  solution,
  solutionUnit,
  uiText,
} from "@/db/schema";
import { buildSnapshot, type ContentSnapshot, type RawContent, validateContent } from "@/lib/content";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Db = typeof db | Tx;

export async function loadRawContent(conn: Db = db): Promise<RawContent> {
  const [units, profiles, needs, solutions, solutionUnits, links, texts, settings] =
    await Promise.all([
      conn.select().from(businessUnit),
      conn.select().from(profile),
      conn.select().from(need),
      conn.select().from(solution),
      conn.select().from(solutionUnit),
      conn.select().from(needSolution),
      conn.select({ key: uiText.key, value: uiText.value }).from(uiText),
      conn.select().from(setting),
    ]);
  return { units, profiles, needs, solutions, solutionUnits, links, texts, settings };
}

/**
 * Valida (RF-14) e publica uma nova versão do conteúdo. Chamado após cada
 * salvamento no admin, dentro da mesma transação da edição.
 */
export async function publishContent(conn: Db, userId: string | null) {
  const raw = await loadRawContent(conn);
  const errors = validateContent(raw);
  if (errors.length) throw new ContentValidationError(errors);
  const [v] = await conn
    .insert(contentVersion)
    .values({ snapshot: buildSnapshot(raw), publishedBy: userId })
    .returning({ id: contentVersion.id });
  latest = null;
  return v.id;
}

export class ContentValidationError extends Error {
  constructor(public errors: string[]) {
    super(errors.join("\n"));
  }
}

// Cache em memória: versões são imutáveis.
const versions = new Map<string, ContentSnapshot>();
let latest: { id: string; at: number } | null = null;
const LATEST_TTL_MS = 5_000;

export async function getVersion(id: string): Promise<ContentSnapshot> {
  const hit = versions.get(id);
  if (hit) return hit;
  const [row] = await db
    .select({ snapshot: contentVersion.snapshot })
    .from(contentVersion)
    .where(eq(contentVersion.id, id));
  if (!row) throw new Error(`content_version ${id} inexistente`);
  const snap = row.snapshot as ContentSnapshot;
  versions.set(id, snap);
  return snap;
}

export async function getLatestVersion(): Promise<{ id: string; snapshot: ContentSnapshot }> {
  if (!latest || Date.now() - latest.at > LATEST_TTL_MS) {
    const [row] = await db
      .select({ id: contentVersion.id })
      .from(contentVersion)
      .orderBy(desc(contentVersion.publishedAt))
      .limit(1);
    if (!row) throw new Error("Nenhum conteúdo publicado. Rode `npm run db:seed`.");
    latest = { id: row.id, at: Date.now() };
  }
  return { id: latest.id, snapshot: await getVersion(latest.id) };
}
