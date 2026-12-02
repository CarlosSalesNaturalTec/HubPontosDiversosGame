import { asc, desc } from "drizzle-orm";
import { BarTable, StatTile } from "@/components/admin/bars";
import { Filters } from "@/components/admin/filters";
import { db } from "@/db";
import { event } from "@/db/schema";
import { compareEvents, distributions, type Funnel, funnel, parseFilters } from "@/server/reports";

const STAGES: { key: keyof Funnel; label: string }[] = [
  { key: "started", label: "Iniciadas" },
  { key: "profile", label: "Perfil escolhido" },
  { key: "needs", label: "Necessidades escolhidas" },
  { key: "registered", label: "Cadastro concluído" },
  { key: "result", label: "Resultado visto" },
  { key: "completed", label: "Concluídas" },
  { key: "spins", label: "Giros validados" },
];

const pct = (v: number, base: number) => (base ? `${Math.round((v / base) * 100)}%` : "—");
const mmss = (s: number | null) =>
  s == null ? "—" : `${Math.floor(s / 60)}min ${String(Math.round(s % 60)).padStart(2, "0")}s`;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const f = parseFilters(await searchParams);
  const events = await db
    .select({ id: event.id, name: event.name, isTest: event.isTest })
    .from(event)
    .orderBy(desc(event.startsOn), asc(event.name));
  const [fun, dist] = await Promise.all([funnel(f), distributions(f)]);
  const comparing = f.eventIds.length >= 2;
  const comparison = comparing
    ? await compareEvents(f, events.filter((e) => f.eventIds.includes(e.id)))
    : [];

  return (
    <div className="grid gap-8">
      <header>
        <h1 className="font-display text-3xl font-semibold text-indigo">Relatórios</h1>
        <p className="mt-1 text-ink-muted">Marque dois ou mais eventos para ver a comparação lado a lado.</p>
      </header>
      <Filters filters={f} events={events} />

      {fun.started === 0 ? (
        <p role="status" className="rounded-[var(--radius)] bg-raised p-6 text-lg font-medium text-indigo shadow-sm">
          Nenhuma interação no período selecionado
        </p>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Indicadores principais">
            <StatTile label="Jornadas iniciadas" value={fun.started.toLocaleString("pt-BR")} />
            <StatTile
              label="Cadastros concluídos"
              value={fun.registered.toLocaleString("pt-BR")}
              hint={`${pct(fun.registered, fun.started)} das iniciadas (meta ≥ 60%)`}
            />
            <StatTile label="Tempo médio até o cadastro" value={mmss(fun.avgSecondsToRegister)} hint="meta ≤ 3 min" />
            <StatTile
              label="Giros validados"
              value={fun.spins.toLocaleString("pt-BR")}
              hint={`${pct(fun.spins, fun.completed)} das concluídas (meta ≥ 80%)`}
            />
          </section>

          <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 text-xl font-semibold text-indigo">Funil da jornada</h2>
            <BarTable
              caption="Funil da jornada: quantidade e percentual sobre as iniciadas"
              max={fun.started}
              rows={STAGES.map((s) => ({
                label: s.label,
                value: fun[s.key] as number,
                note: pct(fun[s.key] as number, fun.started),
              }))}
            />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-semibold text-indigo">Perfis escolhidos</h2>
              <BarTable caption="Perfis escolhidos" rows={dist.profiles.map((r) => ({ label: r.name, value: r.count }))} />
            </section>
            <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
              <h2 className="mb-1 text-xl font-semibold text-indigo">Contatos por unidade de negócio</h2>
              <p className="mb-4 text-sm text-ink-muted">Cada contato conta uma vez por unidade das suas soluções principais.</p>
              <BarTable caption="Contatos por unidade" rows={dist.units.map((r) => ({ label: r.name, value: r.count }))} />
            </section>
            <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-semibold text-indigo">Necessidades mais escolhidas</h2>
              <BarTable caption="Necessidades mais escolhidas (top 20)" rows={dist.needs.map((r) => ({ label: r.name, value: r.count }))} />
            </section>
            <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 text-xl font-semibold text-indigo">Soluções mais recomendadas</h2>
              <BarTable caption="Soluções recomendadas como principais (top 20)" rows={dist.solutions.map((r) => ({ label: r.name, value: r.count }))} />
            </section>
          </div>
        </>
      )}

      {comparing && (
        <section className="overflow-x-auto rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 text-xl font-semibold text-indigo">Comparação entre eventos</h2>
          <table className="w-full min-w-[560px] text-left tabular-nums">
            <thead>
              <tr className="border-b border-indigo/10 text-sm text-ink-muted">
                <th scope="col" className="py-2 pr-4 font-semibold">Indicador</th>
                {comparison.map((c) => (
                  <th key={c.event.id} scope="col" className="py-2 pr-4 font-semibold text-indigo">
                    {c.event.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {STAGES.map((s) => (
                <tr key={s.key} className="border-b border-indigo/5">
                  <th scope="row" className="py-2 pr-4 font-medium">{s.label}</th>
                  {comparison.map((c) => (
                    <td key={c.event.id} className="py-2 pr-4">
                      <strong>{c.funnel[s.key] as number}</strong>{" "}
                      <span className="text-ink-muted">{pct(c.funnel[s.key] as number, c.funnel.started)}</span>
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-b border-indigo/10">
                <th scope="row" className="py-2 pr-4 font-medium">Tempo médio até o cadastro</th>
                {comparison.map((c) => (
                  <td key={c.event.id} className="py-2 pr-4">{mmss(c.funnel.avgSecondsToRegister)}</td>
                ))}
              </tr>
              {[...new Set(comparison.flatMap((c) => c.profiles.map((p) => p.name)))].map((name) => (
                <tr key={name} className="border-b border-indigo/5">
                  <th scope="row" className="py-2 pr-4 text-sm font-medium text-ink-muted">Perfil: {name}</th>
                  {comparison.map((c) => (
                    <td key={c.event.id} className="py-2 pr-4">{c.profiles.find((p) => p.name === name)?.count ?? 0}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
