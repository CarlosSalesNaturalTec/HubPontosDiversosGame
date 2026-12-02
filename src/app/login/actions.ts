"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { appUser, auditLog } from "@/db/schema";
import { authenticate, getCurrentUser, logout, setSessionCookie } from "@/server/auth";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/server/password";

export async function loginAction(_: unknown, form: FormData): Promise<{ error?: string }> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "");
  const r = await authenticate(email, password);
  if (!r.ok) {
    if (r.reason === "locked")
      return {
        error: `Acesso bloqueado por excesso de tentativas. Tente após ${r.lockedUntil?.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Bahia" })} ou peça ao administrador para redefinir sua senha.`,
      };
    if (r.reason === "inactive") return { error: "Usuário desativado. Procure o administrador." };
    return { error: "E-mail ou senha incorretos." };
  }
  await setSessionCookie(r.token);
  if (r.user.mustChangePassword) redirect("/conta/senha");
  if (next.startsWith("/operador") || next.startsWith("/admin")) redirect(next);
  redirect(r.user.role === "operador" ? "/operador" : "/admin");
}

export async function changePasswordAction(_: unknown, form: FormData): Promise<{ error?: string }> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH)
    return { error: `A senha precisa ter ao menos ${MIN_PASSWORD_LENGTH} caracteres.` };
  if (password !== confirm) return { error: "As senhas não conferem." };
  await db
    .update(appUser)
    .set({ passwordHash: await hashPassword(password), mustChangePassword: false })
    .where(eq(appUser.id, user.id));
  await db.insert(auditLog).values({ userId: user.id, action: "troca_senha", entity: "app_user", entityId: user.id });
  redirect(user.role === "operador" ? "/operador" : "/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/login");
}
