/**
 * Validação de giro da roleta pelo Operador (US 2.1, RF-11).
 */
import { and, desc, eq, gt, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { appUser, contact, event, journey, spinCode, spinLog } from "@/db/schema";
import { isValidSpinCodeFormat, normalizeSpinCode } from "@/lib/spin-code";

export const UNDO_WINDOW_MS = 5 * 60_000;

export type SpinLookup =
  | { status: "not_found" }
  | { status: "available"; code: string; name: string; profileName: string }
  | {
      status: "used";
      code: string;
      name: string;
      profileName: string;
      spunAt: string;
      operatorName: string;
      canUndo: boolean;
    };

export async function lookupSpin(eventId: string, rawCode: string, operatorId: string): Promise<SpinLookup> {
  const code = normalizeSpinCode(rawCode);
  if (!isValidSpinCodeFormat(code)) return { status: "not_found" };
  const [row] = await db
    .select({
      code: spinCode.code,
      contactId: spinCode.contactId,
      spunAt: spinCode.spunAt,
      spunBy: spinCode.spunBy,
      operatorName: appUser.name,
      name: contact.name,
    })
    .from(spinCode)
    .innerJoin(contact, eq(contact.id, spinCode.contactId))
    .innerJoin(event, eq(event.id, spinCode.eventId))
    .leftJoin(appUser, eq(appUser.id, spinCode.spunBy))
    .where(and(eq(spinCode.eventId, eventId), eq(spinCode.code, code), eq(event.status, "ativo")))
    .limit(1);
  if (!row) return { status: "not_found" };

  const [last] = await db
    .select({ result: journey.result })
    .from(journey)
    .where(and(eq(journey.contactId, row.contactId), isNotNull(journey.registeredAt)))
    .orderBy(desc(journey.registeredAt))
    .limit(1);
  const profileName = (last?.result as { profileName?: string } | null)?.profileName ?? "—";
  const base = { code: row.code, name: row.name ?? "(dados excluídos)", profileName };

  if (!row.spunAt) return { status: "available", ...base };
  return {
    status: "used",
    ...base,
    spunAt: row.spunAt.toISOString(),
    operatorName: row.operatorName ?? "—",
    canUndo: row.spunBy === operatorId && Date.now() - row.spunAt.getTime() < UNDO_WINDOW_MS,
  };
}

/**
 * Registro atômico: só um UPDATE vence (spun_at IS NULL). O perdedor recebe
 * o estado "used" (US 2.1 C4).
 */
export async function registerSpin(eventId: string, rawCode: string, operatorId: string) {
  const code = normalizeSpinCode(rawCode);
  const won = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(spinCode)
      .set({ spunAt: sql`now()`, spunBy: operatorId })
      .where(
        and(
          eq(spinCode.eventId, eventId),
          eq(spinCode.code, code),
          isNull(spinCode.spunAt),
          sql`exists (select 1 from ${event} where ${event.id} = ${eventId} and ${event.status} = 'ativo')`,
        ),
      )
      .returning({ id: spinCode.id });
    if (row) await tx.insert(spinLog).values({ spinCodeId: row.id, action: "registrado", operatorId });
    return !!row;
  });
  return { registered: won, lookup: await lookupSpin(eventId, code, operatorId) };
}

/** Desfazer: mesmo operador, até 5 minutos (US 2.1 C5). */
export async function undoSpin(eventId: string, rawCode: string, operatorId: string) {
  const code = normalizeSpinCode(rawCode);
  const undone = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(spinCode)
      .set({ spunAt: null, spunBy: null })
      .where(
        and(
          eq(spinCode.eventId, eventId),
          eq(spinCode.code, code),
          eq(spinCode.spunBy, operatorId),
          gt(spinCode.spunAt, new Date(Date.now() - UNDO_WINDOW_MS)),
        ),
      )
      .returning({ id: spinCode.id });
    if (row) await tx.insert(spinLog).values({ spinCodeId: row.id, action: "desfeito", operatorId });
    return !!row;
  });
  return { undone, lookup: await lookupSpin(eventId, code, operatorId) };
}

export async function activeEvents() {
  return db
    .select({ id: event.id, name: event.name, slug: event.slug, isTest: event.isTest })
    .from(event)
    .where(eq(event.status, "ativo"))
    .orderBy(event.name);
}
