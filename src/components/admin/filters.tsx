import type { ReportFilters } from "@/server/reports";

interface Opt {
  id: string;
  name: string;
}

/** Filtros por GET (URL compartilhável). */
export function Filters(p: {
  filters: ReportFilters;
  events: (Opt & { isTest: boolean })[];
  profiles?: Opt[];
  units?: Opt[];
  search?: boolean;
  submitLabel?: string;
}) {
  const f = p.filters;
  return (
    <form method="get" className="grid gap-4 rounded-[var(--radius)] bg-raised p-5 shadow-sm">
      <fieldset>
        <legend className="mb-2 font-semibold text-indigo">Eventos (nenhum marcado = todos)</legend>
        <div className="flex flex-wrap gap-2">
          {p.events.map((e) => (
            <label key={e.id} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-indigo/15 px-4 has-[:checked]:border-brand has-[:checked]:bg-brand/5">
              <input type="checkbox" name="evento" value={e.id} defaultChecked={f.eventIds.includes(e.id)} className="accent-[var(--brand)]" />
              <span className="font-medium text-indigo">
                {e.name}
                {e.isTest ? " (teste)" : ""}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold text-indigo">De</span>
          <input type="date" name="de" defaultValue={f.from} className="field-input" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold text-indigo">Até</span>
          <input type="date" name="ate" defaultValue={f.to} className="field-input" />
        </label>
        {p.profiles && (
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold text-indigo">Perfil</span>
            <select name="perfil" defaultValue={f.profileId ?? ""} className="field-input">
              <option value="">Todos</option>
              {p.profiles.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {p.units && (
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold text-indigo">Unidade de negócio</span>
            <select name="unidade" defaultValue={f.unitId ?? ""} className="field-input">
              <option value="">Todas</option>
              {p.units.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {p.search && (
          <label className="grid gap-1.5 sm:col-span-2">
            <span className="text-sm font-semibold text-indigo">Buscar (nome, e-mail, WhatsApp ou organização)</span>
            <input type="search" name="q" defaultValue={f.q} className="field-input" />
          </label>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="check-row">
          <input type="checkbox" name="testes" value="1" defaultChecked={f.includeTests} className="check-input" />
          <span>Incluir eventos de teste</span>
        </label>
        <button className="btn-primary min-h-11 px-6 text-base">{p.submitLabel ?? "Aplicar filtros"}</button>
      </div>
    </form>
  );
}

export function toQuery(f: ReportFilters): string {
  const q = new URLSearchParams();
  f.eventIds.forEach((id) => q.append("evento", id));
  if (f.from) q.set("de", f.from);
  if (f.to) q.set("ate", f.to);
  if (f.includeTests) q.set("testes", "1");
  if (f.profileId) q.set("perfil", f.profileId);
  if (f.unitId) q.set("unidade", f.unitId);
  if (f.q) q.set("q", f.q);
  return q.toString();
}
