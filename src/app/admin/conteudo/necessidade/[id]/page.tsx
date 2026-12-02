import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton, LinksEditor, NeedForm } from "@/components/admin/content-forms";
import { db } from "@/db";
import { businessUnit, need, needSolution, profile, solution } from "@/db/schema";
import { buildSnapshot } from "@/lib/content";
import { recommend } from "@/lib/recommendation";
import { loadRawContent } from "@/server/content";

export default async function NeedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [n] = await db.select().from(need).where(eq(need.id, id));
  if (!n) notFound();
  const [[p], links, solutions, units, raw] = await Promise.all([
    db.select().from(profile).where(eq(profile.id, n.profileId)),
    db.select().from(needSolution).where(eq(needSolution.needId, id)),
    db.select({ id: solution.id, name: solution.name, active: solution.active }).from(solution).orderBy(asc(solution.name)),
    db.select({ id: businessUnit.id, name: businessUnit.name }).from(businessUnit),
    loadRawContent(),
  ]);
  // Pré-visualização (RF-15): resultado de quem escolhe só esta necessidade.
  // Usa o conteúdo salvo, mesmo se a necessidade estiver inativa.
  const snap = buildSnapshot({ ...raw, needs: raw.needs.map((x) => (x.id === id ? { ...x, active: true } : x)), profiles: raw.profiles.map((x) => (x.id === n.profileId ? { ...x, active: true } : x)) });
  const r = recommend([id], snap.links, snap.solutions);
  const unitName = (uid: string) => units.find((u) => u.id === uid)?.name ?? uid;

  return (
    <div className="grid gap-6">
      <Link href={`/admin/conteudo/perfil/${n.profileId}`} className="btn-ghost w-fit">← {p?.name}</Link>
      <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
        <p className="text-sm font-semibold text-ink-muted">{n.id}</p>
        <h2 className="mb-4 text-xl font-semibold text-indigo">{n.name}</h2>
        <NeedForm profileId={n.profileId} v={n} />
        <div className="mt-2"><DeleteButton kind="need" id={n.id} /></div>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
          <h2 className="mb-1 text-xl font-semibold text-indigo">Soluções ligadas</h2>
          <p className="mb-4 text-sm text-ink-muted">Toda necessidade ativa precisa de ao menos uma solução principal.</p>
          <LinksEditor
            key={links.map((l) => l.solutionId + l.type).join()}
            needId={id}
            links={links.map((l) => ({ solutionId: l.solutionId, type: l.type }))}
            solutions={solutions}
          />
        </section>
        <section aria-labelledby="prev" className="rounded-[var(--radius)] bg-indigo p-5 text-white shadow-sm">
          <h2 id="prev" className="text-xl font-semibold">Pré-visualização</h2>
          <p className="mt-1 text-sm text-white/80">O que o visitante veria escolhendo só esta necessidade (conteúdo salvo).</p>
          {p?.isPartner ? (
            <p className="mt-4">Perfil parceiro: o visitante vê o título “{p.title}” e os tipos escolhidos, sem soluções.</p>
          ) : (
            <>
              <h3 className="mt-5 text-sm font-semibold tracking-[0.15em] text-lilas uppercase">Recomendado para você</h3>
              <ol className="mt-2 grid gap-2">
                {r.recommended.map((s) => (
                  <li key={s.solution.id} className="rounded-xl bg-white/10 px-4 py-2">
                    <span className="font-semibold">{s.solution.name}</span>
                    <span className="ml-2 text-sm text-white/75">{s.score} pts</span>
                  </li>
                ))}
                {r.recommended.length === 0 && <li className="text-white/80">Nenhuma — falta solução principal.</li>}
              </ol>
              <h3 className="mt-5 text-sm font-semibold tracking-[0.15em] text-lilas uppercase">Você também pode se interessar por</h3>
              <ol className="mt-2 grid gap-2">
                {r.alsoInterested.map((s) => (
                  <li key={s.solution.id} className="rounded-xl border border-white/20 px-4 py-2">
                    {s.solution.name} <span className="ml-1 text-sm text-white/75">{s.score} pt</span>
                  </li>
                ))}
                {r.alsoInterested.length === 0 && <li className="text-white/80">—</li>}
              </ol>
            </>
          )}
          <p className="mt-5 text-sm text-white/80">
            Unidades (uso interno): {r.unitIds.map(unitName).join(", ") || "—"}
          </p>
        </section>
      </div>
    </div>
  );
}
