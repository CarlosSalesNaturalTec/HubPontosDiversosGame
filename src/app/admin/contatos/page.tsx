import { asc, desc } from "drizzle-orm";
import Link from "next/link";
import { Filters, toQuery } from "@/components/admin/filters";
import { db } from "@/db";
import { businessUnit, event, profile } from "@/db/schema";
import { formatWhatsapp } from "@/lib/registration";
import { contactHistory, contactRows, parseFilters, TZ } from "@/server/reports";

const dt = (d: Date | string) =>
  new Date(d).toLocaleString("pt-BR", { timeZone: TZ, dateStyle: "short", timeStyle: "short" });
const PAGE = 200;

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  const open = typeof sp.ver === "string" ? sp.ver : undefined;
  const [events, profiles, units, rows] = await Promise.all([
    db.select({ id: event.id, name: event.name, isTest: event.isTest }).from(event).orderBy(desc(event.startsOn), asc(event.name)),
    db.select({ id: profile.id, name: profile.name }).from(profile).orderBy(asc(profile.displayOrder)),
    db.select({ id: businessUnit.id, name: businessUnit.name }).from(businessUnit).orderBy(asc(businessUnit.displayOrder)),
    contactRows(f, PAGE + 1),
  ]);
  const history = open && /^[0-9a-f-]{36}$/i.test(open) ? await contactHistory(open) : null;
  const q = toQuery(f);

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-indigo">Contatos</h1>
          <p className="mt-1 text-ink-muted">Uma linha por contato e evento, com os dados da jornada mais recente.</p>
        </div>
        <a href={`/api/admin/export?${q}`} className="btn-primary min-h-11 px-6 text-base">
          Exportar planilha
        </a>
      </header>
      <Filters filters={f} events={events} profiles={profiles} units={units} search />

      {rows.length === 0 ? (
        <p role="status" className="rounded-[var(--radius)] bg-raised p-6 text-lg font-medium text-indigo shadow-sm">
          Nenhum contato encontrado.
        </p>
      ) : (
        <section className="overflow-x-auto rounded-[var(--radius)] bg-raised shadow-sm">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="border-b border-indigo/10 text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Contato</th>
                <th className="px-4 py-3 font-semibold">Evento / data</th>
                <th className="px-4 py-3 font-semibold">Perfil</th>
                <th className="px-4 py-3 font-semibold">Soluções principais / parceria</th>
                <th className="px-4 py-3 font-semibold">Unidades</th>
                <th className="px-4 py-3 font-semibold">Giro</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, PAGE).map((r) => (
                <tr key={r.contactId} className="border-b border-indigo/5 align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-indigo">{r.name}</p>
                    <p className="text-ink-muted">{r.email}</p>
                    <p className="text-ink-muted">{r.whatsapp ? formatWhatsapp(r.whatsapp) : ""}</p>
                    <p className="text-ink-muted">
                      {r.organization} · {r.city}/{r.uf}
                    </p>
                    <p className="text-ink-muted">{r.marketingOptIn ? "Aceita comunicações" : "Não aceita comunicações"}</p>
                    <Link href={`?${q}${q ? "&" : ""}ver=${r.contactId}#historico`} className="mt-1 inline-block font-semibold text-brand underline-offset-4 hover:underline">
                      Histórico ({r.journeys} {r.journeys === 1 ? "jornada" : "jornadas"})
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {r.eventName}
                    {r.isTest && " (teste)"}
                    <br />
                    <span className="text-ink-muted">{dt(r.registeredAt)}</span>
                  </td>
                  <td className="px-4 py-3">{r.profileName}</td>
                  <td className="px-4 py-3">{(r.isPartner ? r.partnershipTypes : r.solutionNames).join("; ")}</td>
                  <td className="px-4 py-3">{r.unitNames.join("; ")}</td>
                  <td className="px-4 py-3">
                    <span className="font-mono">{r.spinCode}</span>
                    <br />
                    {r.spunAt ? <span className="font-semibold text-ok">✓ {dt(r.spunAt)}</span> : <span className="text-ink-muted">Não validado</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > PAGE && (
            <p className="px-4 py-3 text-ink-muted">Mostrando os {PAGE} mais recentes. Refine a busca ou exporte a planilha completa.</p>
          )}
        </section>
      )}

      {history && (
        <section id="historico" className="rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
          <h2 className="text-xl font-semibold text-indigo">Histórico de jornadas</h2>
          <ol className="mt-4 grid gap-3">
            {[...history].map((h, i) => (
              <li key={i} className="rounded-2xl bg-surface p-4">
                <p className="font-semibold text-indigo">
                  {dt(h.started_at)} · {h.mode === "tablet" ? "Tablet" : "Celular"} ·{" "}
                  {h.completed_at ? "Concluída" : h.registered_at ? "Cadastro concluído" : "Não concluída"}
                </p>
                {h.result && (
                  <p className="mt-1 text-ink-muted">
                    {h.result.profileName} — {h.result.title}.{" "}
                    {(h.result.recommended?.length ? h.result.recommended.map((s) => s.name) : h.result.partnershipTypes ?? []).join("; ")}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
