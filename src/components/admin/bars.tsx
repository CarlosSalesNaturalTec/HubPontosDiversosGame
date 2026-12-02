/**
 * Barras horizontais de série única (magnitude → uma cor, a da marca).
 * Semântica de tabela: leitores de tela leem rótulo, valor e percentual.
 * Valores em texto (tokens de texto), barra apenas como reforço visual.
 */
export function BarTable(p: {
  caption: string;
  rows: { label: string; value: number; note?: string }[];
  max?: number;
  valueHeader?: string;
  empty?: string;
}) {
  const max = p.max ?? Math.max(1, ...p.rows.map((r) => r.value));
  if (p.rows.length === 0) return <p className="text-ink-muted">{p.empty ?? "Sem dados."}</p>;
  return (
    <table className="w-full border-separate border-spacing-y-1.5 text-left">
      <caption className="sr-only">{p.caption}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">Item</th>
          <th scope="col">{p.valueHeader ?? "Quantidade"}</th>
        </tr>
      </thead>
      <tbody>
        {p.rows.map((r) => {
          const pct = (r.value / max) * 100;
          return (
            <tr key={r.label} className="group" title={`${r.label}: ${r.value}${r.note ? ` (${r.note})` : ""}`}>
              <th scope="row" className="w-[45%] py-1 pr-4 align-middle text-sm font-medium text-ink">
                {r.label}
              </th>
              <td className="py-1 align-middle">
                <div className="flex items-center gap-3">
                  <div className="h-3 flex-1 rounded-r bg-transparent">
                    <div
                      className="h-3 rounded-r bg-brand transition-opacity group-hover:opacity-80"
                      style={{ width: `${Math.max(pct, r.value > 0 ? 1.5 : 0)}%` }}
                    />
                  </div>
                  <span className="w-24 shrink-0 text-right text-sm tabular-nums text-ink">
                    <strong className="font-semibold">{r.value.toLocaleString("pt-BR")}</strong>
                    {r.note && <span className="ml-1 text-ink-muted">{r.note}</span>}
                  </span>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
      <p className="text-sm font-semibold text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-4xl font-semibold text-indigo tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}
    </div>
  );
}
