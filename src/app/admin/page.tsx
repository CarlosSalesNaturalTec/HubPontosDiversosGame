import { desc } from "drizzle-orm";
import { EditEventToggle, EventForm } from "@/components/admin/forms";
import { db } from "@/db";
import { event } from "@/db/schema";
import { serverOrigin } from "@/server/origin";
import { setEventStatusAction } from "./actions";

const STATUS = {
  rascunho: { label: "Rascunho", cls: "bg-indigo/10 text-indigo" },
  ativo: { label: "Ativo", cls: "bg-ok text-white" },
  encerrado: { label: "Encerrado", cls: "bg-ink-muted text-white" },
} as const;

const br = (d: string | null) => (d ? d.split("-").reverse().join("/") : "—");

export default async function EventsPage() {
  const [events, origin] = await Promise.all([
    db.select().from(event).orderBy(desc(event.startsOn), desc(event.createdAt)),
    serverOrigin(),
  ]);
  return (
    <div className="grid gap-10">
      <section>
        <h1 className="font-display text-3xl font-semibold text-indigo">Eventos</h1>
        <p className="mt-1 text-ink-muted">
          Cada evento tem um link para o celular do visitante e outro para o tablet do estande. Só eventos
          ativos aceitam jornadas.
        </p>
        <ul className="mt-6 grid gap-4">
          {events.map((e) => {
            const visitor = `${origin}/e/${e.slug}`;
            const tablet = `${visitor}/tablet`;
            const st = STATUS[e.status];
            return (
              <li key={e.id} className="rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-semibold text-indigo">{e.name}</h2>
                      <span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${st.cls}`}>{st.label}</span>
                      {e.isTest && (
                        <span className="rounded-full border border-indigo/30 px-3 py-0.5 text-sm font-semibold text-indigo">
                          Teste
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-ink-muted">
                      {e.location || "Local a definir"} · {br(e.startsOn)} a {br(e.endsOn)} · inatividade{" "}
                      {e.idleTimeoutSeconds}s
                    </p>
                  </div>
                  <form action={setEventStatusAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={e.id} />
                    {e.status !== "ativo" && (
                      <button name="status" value="ativo" className="btn-primary min-h-11 px-5 text-base">
                        {e.status === "encerrado" ? "Reabrir" : "Ativar"}
                      </button>
                    )}
                    {e.status === "ativo" && (
                      <button name="status" value="encerrado" className="btn-secondary min-h-11 px-5 text-base">
                        Encerrar
                      </button>
                    )}
                  </form>
                </div>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                  {[
                    { k: "Visitante (QR code)", url: visitor, mode: "visitante" },
                    { k: "Modo tablet", url: tablet, mode: "tablet" },
                  ].map((l) => (
                    <div key={l.k} className="rounded-2xl bg-surface p-4">
                      <dt className="text-sm font-semibold text-ink-muted">{l.k}</dt>
                      <dd className="mt-1 break-all">
                        <a href={l.url} target="_blank" className="font-medium text-brand underline-offset-4 hover:underline">
                          {l.url}
                        </a>
                      </dd>
                      <dd className="mt-2 flex gap-3 text-sm font-semibold">
                        <a href={`/api/admin/qr?id=${e.id}&mode=${l.mode}&format=png`} className="text-indigo underline underline-offset-4">
                          QR PNG
                        </a>
                        <a href={`/api/admin/qr?id=${e.id}&mode=${l.mode}&format=svg`} className="text-indigo underline underline-offset-4">
                          QR SVG
                        </a>
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-3">
                  <EditEventToggle
                    values={{
                      id: e.id,
                      name: e.name,
                      location: e.location,
                      startsOn: e.startsOn,
                      endsOn: e.endsOn,
                      isTest: e.isTest,
                      idleTimeoutSeconds: e.idleTimeoutSeconds,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 text-xl font-semibold text-indigo">Novo evento</h2>
        <EventForm />
      </section>
    </div>
  );
}
