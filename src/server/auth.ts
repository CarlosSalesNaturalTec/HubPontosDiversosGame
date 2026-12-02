/**
 * Autenticação de Administradores e Operadores (US 6.1, RF-19).
 * Usuários criados pelo admin com senha provisória (troca obrigatória no
 * primeiro acesso). Sessão por cookie httpOnly; no banco só o hash do token.
 */
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { appUser, auditLog, session } from "@/db/schema";
import { verifyPassword } from "./password";

export const SESSION_COOKIE = "tc_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 h (um dia de evento)
export const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

export type Role = "admin" | "operador";
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export type LoginResult =
  | { ok: true; user: CurrentUser; token: string }
  | { ok: false; reason: "invalid" | "locked" | "inactive"; lockedUntil?: Date };

export async function authenticate(emailRaw: string, password: string): Promise<LoginResult> {
  const email = emailRaw.trim().toLowerCase();
  const [u] = await db.select().from(appUser).where(eq(appUser.email, email)).limit(1);
  if (!u) {
    await verifyPassword(password, "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAA"); // tempo constante aproximado
    return { ok: false, reason: "invalid" };
  }
  if (!u.active) return { ok: false, reason: "inactive" };
  if (u.lockedUntil && u.lockedUntil > new Date())
    return { ok: false, reason: "locked", lockedUntil: u.lockedUntil };

  if (!(await verifyPassword(password, u.passwordHash))) {
    const attempts = u.failedAttempts + 1;
    const lockedUntil =
      attempts >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null;
    await db
      .update(appUser)
      .set({ failedAttempts: lockedUntil ? 0 : attempts, lockedUntil })
      .where(eq(appUser.id, u.id));
    if (lockedUntil) {
      await db.insert(auditLog).values({
        userId: u.id,
        action: "bloqueio_login",
        entity: "app_user",
        entityId: u.id,
      });
      return { ok: false, reason: "locked", lockedUntil };
    }
    return { ok: false, reason: "invalid" };
  }

  await db.update(appUser).set({ failedAttempts: 0, lockedUntil: null }).where(eq(appUser.id, u.id));
  const token = randomBytes(32).toString("base64url");
  await db.insert(session).values({
    tokenHash: sha256(token),
    userId: u.id,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  return {
    ok: true,
    token,
    user: { id: u.id, name: u.name, email: u.email, role: u.role, mustChangePassword: u.mustChangePassword },
  };
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(session).where(eq(session.tokenHash, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({
      id: appUser.id,
      name: appUser.name,
      email: appUser.email,
      role: appUser.role,
      active: appUser.active,
      mustChangePassword: appUser.mustChangePassword,
    })
    .from(session)
    .innerJoin(appUser, eq(appUser.id, session.userId))
    .where(and(eq(session.tokenHash, sha256(token)), gt(session.expiresAt, new Date())))
    .limit(1);
  if (!row || !row.active) return null; // US 6.1 C3: desativado perde acesso imediatamente
  return { id: row.id, name: row.name, email: row.email, role: row.role, mustChangePassword: row.mustChangePassword };
}

/** Para páginas: redireciona ao login se não autenticado/sem papel. */
export async function requireUser(roles: Role[] = ["admin", "operador"]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/conta/senha");
  if (!roles.includes(user.role)) redirect(user.role === "operador" ? "/operador" : "/admin");
  return user;
}

/** Para rotas de API: null ⇒ responder 401/403. */
export async function apiUser(roles: Role[] = ["admin", "operador"]): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword || !roles.includes(user.role)) return null;
  return user;
}
