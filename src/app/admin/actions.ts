"use server";

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { appUser, auditLog, event, session } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { generateTempPassword, hashPassword } from "@/server/password";

export type ActionState = { error?: string; ok?: string; tempPassword?: string };

function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
}

const audit = (userId: string, action: string, entity: string, entityId: string, details?: unknown) =>
  db.insert(auditLog).values({ userId, action, entity, entityId, details });

// ─── Eventos (US 4.1) ──────────────────────────────────────────────────────

const eventSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome").max(120),
    location: z.string().trim().max(120).optional(),
    startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data de início"),
    endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data de fim"),
    isTest: z.boolean(),
    idleTimeoutSeconds: z.coerce.number().int().min(30, "Mínimo 30 s").max(300, "Máximo 300 s"),
  })
  .refine((v) => v.endsOn >= v.startsOn, { message: "A data de fim deve ser igual ou posterior ao início" });

function readEvent(form: FormData) {
  return eventSchema.safeParse({
    name: form.get("name"),
    location: form.get("location") || undefined,
    startsOn: form.get("startsOn"),
    endsOn: form.get("endsOn"),
    isTest: form.get("isTest") === "on",
    idleTimeoutSeconds: form.get("idleTimeoutSeconds") || 90,
  });
}

export async function createEventAction(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["admin"]);
  const v = readEvent(form);
  if (!v.success) return { error: v.error.issues[0].message };
  const slug = `${slugify(v.data.name) || "evento"}-${randomBytes(2).toString("hex")}`;
  const [e] = await db.insert(event).values({ ...v.data, slug, status: "rascunho" }).returning({ id: event.id });
  await audit(user.id, "criar", "event", e.id, v.data);
  revalidatePath("/admin");
  return { ok: "Evento criado como Rascunho." };
}

export async function updateEventAction(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["admin"]);
  const id = String(form.get("id"));
  const v = readEvent(form);
  if (!v.success) return { error: v.error.issues[0].message };
  await db.update(event).set({ ...v.data, updatedAt: new Date() }).where(eq(event.id, id));
  await audit(user.id, "editar", "event", id, v.data);
  revalidatePath("/admin");
  return { ok: "Evento salvo." };
}

export async function setEventStatusAction(form: FormData) {
  const user = await requireUser(["admin"]);
  const id = String(form.get("id"));
  const status = z.enum(["rascunho", "ativo", "encerrado"]).parse(form.get("status"));
  await db.update(event).set({ status, updatedAt: new Date() }).where(eq(event.id, id));
  await audit(user.id, `status_${status}`, "event", id);
  revalidatePath("/admin");
}

// ─── Usuários (US 6.1) — criados pelo admin, com senha provisória ─────────

const userSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome").max(120),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  role: z.enum(["admin", "operador"]),
});

export async function createUserAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const v = userSchema.safeParse({ name: form.get("name"), email: form.get("email"), role: form.get("role") });
  if (!v.success) return { error: v.error.issues[0].message };
  const tempPassword = generateTempPassword();
  const created = await db
    .insert(appUser)
    .values({ ...v.data, passwordHash: await hashPassword(tempPassword), mustChangePassword: true })
    .onConflictDoNothing()
    .returning({ id: appUser.id });
  if (!created[0]) return { error: "Já existe um usuário com este e-mail." };
  await audit(admin.id, "criar", "app_user", created[0].id, { email: v.data.email, role: v.data.role });
  revalidatePath("/admin/usuarios");
  return { ok: `Usuário ${v.data.email} criado.`, tempPassword };
}

/** Gera nova senha provisória e desbloqueia (US 6.1 C2). */
export async function resetPasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const id = String(form.get("id"));
  const tempPassword = generateTempPassword();
  await db
    .update(appUser)
    .set({ passwordHash: await hashPassword(tempPassword), mustChangePassword: true, failedAttempts: 0, lockedUntil: null })
    .where(eq(appUser.id, id));
  await db.delete(session).where(eq(session.userId, id));
  await audit(admin.id, "redefinir_senha", "app_user", id);
  revalidatePath("/admin/usuarios");
  return { ok: "Senha redefinida.", tempPassword };
}

export async function setUserActiveAction(form: FormData) {
  const admin = await requireUser(["admin"]);
  const id = String(form.get("id"));
  if (id === admin.id) return; // não se desativa
  const active = form.get("active") === "true";
  await db.update(appUser).set({ active }).where(eq(appUser.id, id));
  if (!active) await db.delete(session).where(eq(session.userId, id));
  await audit(admin.id, active ? "reativar" : "desativar", "app_user", id);
  revalidatePath("/admin/usuarios");
}
