import { asc } from "drizzle-orm";
import { ResetPasswordButton, UserForm } from "@/components/admin/forms";
import { db } from "@/db";
import { appUser } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { setUserActiveAction } from "../actions";

export default async function UsersPage() {
  const me = await requireUser(["admin"]);
  const users = await db.select().from(appUser).orderBy(asc(appUser.name));
  const now = new Date();
  return (
    <div className="grid gap-8">
      <section>
        <h1 className="font-display text-3xl font-semibold text-indigo">Usuários</h1>
        <p className="mt-1 text-ink-muted">
          Operadores acessam apenas a validação de giros. A senha provisória é exibida uma única vez e deve ser
          trocada no primeiro acesso.
        </p>
      </section>
      <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 text-xl font-semibold text-indigo">Novo usuário</h2>
        <UserForm />
      </section>
      <section className="overflow-x-auto rounded-[var(--radius)] bg-raised shadow-sm">
        <table className="w-full min-w-[640px] text-left">
          <thead className="border-b border-indigo/10 text-sm text-ink-muted">
            <tr>
              <th className="px-5 py-3 font-semibold">Nome</th>
              <th className="px-5 py-3 font-semibold">Papel</th>
              <th className="px-5 py-3 font-semibold">Situação</th>
              <th className="px-5 py-3 font-semibold">Ações</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const locked = u.lockedUntil && u.lockedUntil > now;
              return (
                <tr key={u.id} className="border-b border-indigo/5 align-top last:border-0">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-indigo">{u.name}</p>
                    <p className="text-sm text-ink-muted">{u.email}</p>
                  </td>
                  <td className="px-5 py-4">{u.role === "admin" ? "Administrador(a)" : "Operador(a)"}</td>
                  <td className="px-5 py-4">
                    {!u.active ? "Desativado" : locked ? "Bloqueado (tentativas)" : u.mustChangePassword ? "Aguardando 1º acesso" : "Ativo"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-start gap-2">
                      <ResetPasswordButton id={u.id} />
                      {u.id !== me.id && (
                        <form action={setUserActiveAction}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="active" value={String(!u.active)} />
                          <button className="btn-ghost text-sm">{u.active ? "Desativar" : "Reativar"}</button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
