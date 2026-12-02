"use server";

/**
 * Edição de conteúdo (US 3.1, 3.2, 3.4). Toda alteração roda numa transação
 * que valida as regras RF-14 e publica uma nova versão (RF-13); se a regra
 * falhar, nada é salvo.
 */
import { and, eq, like, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  auditLog,
  businessUnit,
  need,
  needSolution,
  profile,
  solution,
  solutionUnit,
  uiText,
} from "@/db/schema";
import { requireUser } from "@/server/auth";
import { ContentValidationError, publishContent } from "@/server/content";

export type FormState = { error?: string; ok?: string; savedAt?: number };
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function mutate(
  entity: string,
  entityId: string,
  action: string,
  fn: (tx: Tx) => Promise<void>,
  okMsg = "Salvo e publicado.",
): Promise<FormState> {
  const user = await requireUser(["admin"]);
  try {
    await db.transaction(async (tx) => {
      await fn(tx);
      await publishContent(tx, user.id);
      await tx.insert(auditLog).values({ userId: user.id, action, entity, entityId });
    });
  } catch (e) {
    if (e instanceof ContentValidationError) return { error: e.errors.join(" · ") };
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
  revalidatePath("/admin/conteudo", "layout");
  revalidatePath("/admin/textos");
  return { ok: okMsg, savedAt: Date.now() };
}

class UserError extends Error {}

const str = (max: number, label: string) =>
  z.string().trim().min(1, `Informe ${label}`).max(max, `${label}: máximo de ${max} caracteres`);
const optStr = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label}: máximo de ${max} caracteres`)
    .transform((v) => v || null);
const order = z.coerce.number().int().min(0).max(9999);
const bool = (v: FormDataEntryValue | null) => v === "on" || v === "true";

function first(e: z.ZodError) {
  return { error: e.issues[0].message } satisfies FormState;
}

async function nextId(tx: Tx, table: typeof profile | typeof solution | typeof businessUnit | typeof need, prefix: string, width: number) {
  const rows = await tx.select({ id: table.id }).from(table).where(like(table.id, `${prefix}%`));
  const max = rows.reduce((m, r) => Math.max(m, Number(r.id.slice(prefix.length)) || 0), 0);
  return prefix + String(max + 1).padStart(width, "0");
}

/** Item usado em alguma jornada não pode ser excluído (US 3.1 C2). */
async function usedInJourney(tx: Tx, kind: "profile" | "need" | "solution" | "unit", id: string) {
  const cond = {
    profile: sql`profile_id = ${id}`,
    need: sql`${id} = any(need_ids)`,
    unit: sql`${id} = any(unit_ids)`,
    solution: sql`(result->'recommended' @> ${JSON.stringify([{ id }])}::jsonb or result->'alsoInterested' @> ${JSON.stringify([{ id }])}::jsonb)`,
  }[kind];
  const [r] = await tx.execute<{ used: boolean }>(sql`select exists(select 1 from journey where ${cond}) as used`);
  return r.used;
}

// ─── Perfis ────────────────────────────────────────────────────────────────

const profileSchema = z.object({
  name: str(80, "o nome"),
  description: optStr(140, "Descrição curta"),
  title: optStr(40, "Título"),
  titleDescription: optStr(280, "Descrição do título"),
  displayOrder: order,
});

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const v = profileSchema.safeParse(Object.fromEntries(form));
  if (!v.success) return first(v.error);
  const id = String(form.get("id") ?? "");
  const active = bool(form.get("active"));
  return mutate("profile", id || "novo", id ? "editar" : "criar", async (tx) => {
    if (id) {
      await tx.update(profile).set({ ...v.data, active, updatedAt: new Date() }).where(eq(profile.id, id));
    } else {
      // Novo perfil nasce inativo: precisa de necessidades antes de ativar (US 3.2 C3).
      await tx.insert(profile).values({ ...v.data, id: await nextId(tx, profile, "P", 2), active: false });
    }
  }, id ? "Perfil salvo e publicado." : "Perfil criado (inativo). Cadastre necessidades e depois ative.");
}

// ─── Necessidades e ligações ───────────────────────────────────────────────

const needSchema = z.object({ name: str(140, "o nome"), displayOrder: order });

export async function saveNeed(_: FormState, form: FormData): Promise<FormState> {
  const v = needSchema.safeParse(Object.fromEntries(form));
  if (!v.success) return first(v.error);
  const id = String(form.get("id") ?? "");
  const profileId = String(form.get("profileId") ?? "");
  const active = bool(form.get("active"));
  return mutate("need", id || "nova", id ? "editar" : "criar", async (tx) => {
    if (id) {
      await tx.update(need).set({ ...v.data, active, updatedAt: new Date() }).where(eq(need.id, id));
    } else {
      // Nova necessidade nasce inativa: precisa de solução principal antes (US 3.2 C2).
      const nid = await nextId(tx, need, `N${profileId.replace(/^P/, "")}-`, 2);
      await tx.insert(need).values({ ...v.data, id: nid, profileId, active: false });
    }
  }, id ? "Necessidade salva e publicada." : "Necessidade criada (inativa). Ligue soluções e depois ative.");
}

export async function saveLinks(_: FormState, form: FormData): Promise<FormState> {
  const needId = String(form.get("needId") ?? "");
  const entries = form
    .getAll("link")
    .map(String)
    .map((s) => {
      const [solutionId, type] = s.split(":");
      return { solutionId, type };
    })
    .filter((l): l is { solutionId: string; type: "principal" | "complementar" } =>
      !!l.solutionId && (l.type === "principal" || l.type === "complementar"),
    );
  const ids = entries.map((e) => e.solutionId);
  if (new Set(ids).size !== ids.length) return { error: "A mesma solução foi ligada duas vezes." };
  return mutate("need_solution", needId, "editar_ligacoes", async (tx) => {
    await tx.delete(needSolution).where(eq(needSolution.needId, needId));
    if (entries.length) await tx.insert(needSolution).values(entries.map((e) => ({ ...e, needId })));
  }, "Ligações salvas e publicadas.");
}

// ─── Soluções ──────────────────────────────────────────────────────────────

const solutionSchema = z.object({
  name: str(80, "o nome"),
  description: optStr(140, "Descrição curta"),
  displayOrder: order,
});

export async function saveSolution(_: FormState, form: FormData): Promise<FormState> {
  const v = solutionSchema.safeParse(Object.fromEntries(form));
  if (!v.success) return first(v.error);
  const id = String(form.get("id") ?? "");
  const active = bool(form.get("active"));
  const unitIds = form.getAll("unit").map(String);
  if (unitIds.length === 0) return { error: "A solução precisa de ao menos uma unidade de negócio." };
  return mutate("solution", id || "nova", id ? "editar" : "criar", async (tx) => {
    const sid = id || (await nextId(tx, solution, "S", 3));
    if (id) await tx.update(solution).set({ ...v.data, active, updatedAt: new Date() }).where(eq(solution.id, id));
    else await tx.insert(solution).values({ ...v.data, id: sid, active: true });
    await tx.delete(solutionUnit).where(eq(solutionUnit.solutionId, sid));
    await tx.insert(solutionUnit).values(unitIds.map((unitId) => ({ solutionId: sid, unitId })));
  });
}

// ─── Unidades ──────────────────────────────────────────────────────────────

const unitSchema = z.object({ name: str(80, "o nome"), description: optStr(140, "Descrição"), displayOrder: order });

export async function saveUnit(_: FormState, form: FormData): Promise<FormState> {
  const v = unitSchema.safeParse(Object.fromEntries(form));
  if (!v.success) return first(v.error);
  const id = String(form.get("id") ?? "");
  const active = id ? bool(form.get("active")) : true;
  return mutate("business_unit", id || "nova", id ? "editar" : "criar", async (tx) => {
    if (id) await tx.update(businessUnit).set({ ...v.data, active, updatedAt: new Date() }).where(eq(businessUnit.id, id));
    else await tx.insert(businessUnit).values({ ...v.data, id: await nextId(tx, businessUnit, "U", 2) });
  });
}

// ─── Exclusão (só sem histórico) ───────────────────────────────────────────

export async function deleteItem(_: FormState, form: FormData): Promise<FormState> {
  const kind = z.enum(["profile", "need", "solution", "unit"]).parse(form.get("kind"));
  const id = String(form.get("id") ?? "");
  return mutate(kind, id, "excluir", async (tx) => {
    if (await usedInJourney(tx, kind, id))
      throw new UserError("Este item já foi usado em jornadas e não pode ser excluído. Use “Inativar” para preservar os relatórios.");
    if (kind === "need") {
      await tx.delete(needSolution).where(eq(needSolution.needId, id));
      await tx.delete(need).where(eq(need.id, id));
    } else if (kind === "solution") {
      await tx.delete(needSolution).where(eq(needSolution.solutionId, id));
      await tx.delete(solutionUnit).where(eq(solutionUnit.solutionId, id));
      await tx.delete(solution).where(eq(solution.id, id));
    } else if (kind === "unit") {
      await tx.delete(solutionUnit).where(eq(solutionUnit.unitId, id));
      await tx.delete(businessUnit).where(eq(businessUnit.id, id));
    } else {
      const needs = await tx.select({ id: need.id }).from(need).where(eq(need.profileId, id));
      for (const n of needs) {
        if (await usedInJourney(tx, "need", n.id))
          throw new UserError("Uma necessidade deste perfil já foi usada em jornadas. Use “Inativar”.");
        await tx.delete(needSolution).where(eq(needSolution.needId, n.id));
      }
      await tx.delete(need).where(eq(need.profileId, id));
      await tx.delete(profile).where(eq(profile.id, id));
    }
  }, "Item excluído.");
}

// ─── Textos (US 3.4) ───────────────────────────────────────────────────────

export async function saveText(_: FormState, form: FormData): Promise<FormState> {
  const key = String(form.get("key") ?? "");
  const value = String(form.get("value") ?? "").trim();
  const [row] = await db.select({ max: uiText.maxLength }).from(uiText).where(eq(uiText.key, key));
  if (!row) return { error: "Texto inexistente." };
  if (!value) return { error: "O texto não pode ficar vazio." };
  if (value.length > row.max)
    return { error: `Excede o limite em ${value.length - row.max} caractere(s) (máximo ${row.max}).` };
  return mutate("ui_text", key, "editar", async (tx) => {
    await tx.update(uiText).set({ value, updatedAt: new Date() }).where(and(eq(uiText.key, key)));
  });
}
