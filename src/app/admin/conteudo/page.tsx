import { asc, sql } from "drizzle-orm";
import Link from "next/link";
import { ProfileForm } from "@/components/admin/content-forms";
import { db } from "@/db";
import { need, profile } from "@/db/schema";

export default async function ProfilesPage() {
  const [profiles, counts] = await Promise.all([
    db.select().from(profile).orderBy(asc(profile.displayOrder), asc(profile.id)),
    db
      .select({ profileId: need.profileId, total: sql<number>`count(*)::int`, active: sql<number>`count(*) filter (where ${need.active})::int` })
      .from(need)
      .groupBy(need.profileId),
  ]);
  return (
    <div className="grid gap-4">
      <ul className="grid gap-3">
        {profiles.map((p) => {
          const c = counts.find((x) => x.profileId === p.id);
          return (
            <li key={p.id} className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink-muted">
                    {p.id} · ordem {p.displayOrder} {p.isPartner && "· perfil parceiro"}
                  </p>
                  <h2 className="text-lg font-semibold text-indigo">
                    {p.name} {!p.active && <span className="ml-2 rounded-full bg-indigo/10 px-2 py-0.5 text-sm">Inativo</span>}
                  </h2>
                  <p className="text-ink-muted">Título: {p.title ?? "—"}</p>
                </div>
                <Link href={`/admin/conteudo/perfil/${p.id}`} className="btn-secondary min-h-11 text-base">
                  {p.isPartner ? "Tipos de parceria" : "Necessidades"} ({c?.active ?? 0}/{c?.total ?? 0})
                </Link>
              </div>
              <details className="mt-3">
                <summary className="btn-ghost cursor-pointer text-sm">Editar perfil</summary>
                <div className="mt-3">
                  <ProfileForm v={p} />
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-indigo">Novo perfil</h2>
        <ProfileForm />
      </section>
    </div>
  );
}
