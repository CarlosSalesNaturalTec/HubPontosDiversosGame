import { asc, sql } from "drizzle-orm";
import { DeleteButton, SolutionForm } from "@/components/admin/content-forms";
import { db } from "@/db";
import { businessUnit, needSolution, solution, solutionUnit } from "@/db/schema";

export default async function SolutionsPage() {
  const [solutions, su, units, usage] = await Promise.all([
    db.select().from(solution).orderBy(asc(solution.displayOrder), asc(solution.id)),
    db.select().from(solutionUnit),
    db.select({ id: businessUnit.id, name: businessUnit.name, active: businessUnit.active }).from(businessUnit).orderBy(asc(businessUnit.displayOrder)),
    db.select({ id: needSolution.solutionId, n: sql<number>`count(*)::int` }).from(needSolution).groupBy(needSolution.solutionId),
  ]);
  return (
    <div className="grid gap-4">
      <p className="text-ink-muted">
        Uma solução pode aparecer em necessidades de vários perfis; alterar o nome vale para todos. {solutions.length} soluções.
      </p>
      <ul className="grid gap-3">
        {solutions.map((s) => {
          const unitIds = su.filter((x) => x.solutionId === s.id).map((x) => x.unitId);
          return (
            <li key={s.id} className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-2">
                  <span>
                    <span className="text-sm font-semibold text-ink-muted">{s.id} · </span>
                    <span className="text-lg font-semibold text-indigo">{s.name}</span>
                    {!s.active && <span className="ml-2 rounded-full bg-indigo/10 px-2 py-0.5 text-sm">Inativa</span>}
                  </span>
                  <span className="text-sm text-ink-muted">
                    {units.filter((u) => unitIds.includes(u.id)).map((u) => u.name).join(", ")} · {usage.find((x) => x.id === s.id)?.n ?? 0} ligações
                  </span>
                </summary>
                <div className="mt-4 grid gap-2">
                  <SolutionForm v={{ ...s, unitIds }} units={units} />
                  <DeleteButton kind="solution" id={s.id} />
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-indigo">Nova solução</h2>
        <SolutionForm units={units} />
      </section>
    </div>
  );
}
