import { asc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton, NeedForm, ProfileForm } from "@/components/admin/content-forms";
import { db } from "@/db";
import { need, needSolution, profile } from "@/db/schema";

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p] = await db.select().from(profile).where(eq(profile.id, id));
  if (!p) notFound();
  const needs = await db
    .select({
      id: need.id,
      name: need.name,
      displayOrder: need.displayOrder,
      active: need.active,
      principal: sql<number>`(select count(*)::int from ${needSolution} ns where ns.need_id = ${need.id} and ns.type = 'principal')`,
      total: sql<number>`(select count(*)::int from ${needSolution} ns where ns.need_id = ${need.id})`,
    })
    .from(need)
    .where(eq(need.profileId, id))
    .orderBy(asc(need.displayOrder), asc(need.id));
  const word = p.isPartner ? "Tipo de parceria" : "Necessidade";
  return (
    <div className="grid gap-6">
      <Link href="/admin/conteudo" className="btn-ghost w-fit">← Perfis</Link>
      <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
        <p className="text-sm font-semibold text-ink-muted">{p.id}</p>
        <h2 className="mb-4 text-xl font-semibold text-indigo">{p.name}</h2>
        <ProfileForm v={p} />
        <div className="mt-3"><DeleteButton kind="profile" id={p.id} label="Excluir perfil" /></div>
      </section>
      <section>
        <h2 className="mb-3 text-xl font-semibold text-indigo">{p.isPartner ? "Tipos de parceria" : "Necessidades"}</h2>
        <ul className="grid gap-3">
          {needs.map((n) => (
            <li key={n.id} className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink-muted">{n.id} · ordem {n.displayOrder}</p>
                  <p className="text-lg font-semibold text-indigo">
                    {n.name} {!n.active && <span className="ml-2 rounded-full bg-indigo/10 px-2 py-0.5 text-sm">Inativa</span>}
                  </p>
                  <p className={n.principal === 0 ? "font-semibold text-danger" : "text-ink-muted"}>
                    {n.principal} principal(is) · {n.total - n.principal} complementar(es)
                  </p>
                </div>
                <Link href={`/admin/conteudo/necessidade/${n.id}`} className="btn-secondary min-h-11 text-base">
                  Soluções e pré-visualização
                </Link>
              </div>
              <details className="mt-3">
                <summary className="btn-ghost cursor-pointer text-sm">Editar</summary>
                <div className="mt-3 grid gap-2">
                  <NeedForm profileId={p.id} v={n} />
                  <DeleteButton kind="need" id={n.id} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-indigo">Novo(a) {word.toLowerCase()}</h2>
        <NeedForm profileId={p.id} />
      </section>
    </div>
  );
}
