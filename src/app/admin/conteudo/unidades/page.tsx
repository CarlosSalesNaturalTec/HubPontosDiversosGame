import { asc } from "drizzle-orm";
import { DeleteButton, UnitForm } from "@/components/admin/content-forms";
import { db } from "@/db";
import { businessUnit } from "@/db/schema";

export default async function UnitsPage() {
  const units = await db.select().from(businessUnit).orderBy(asc(businessUnit.displayOrder));
  return (
    <div className="grid gap-4">
      <p className="text-ink-muted">Unidades nunca aparecem para o visitante; servem para direcionar os contatos.</p>
      <ul className="grid gap-3">
        {units.map((u) => (
          <li key={u.id} className="grid gap-2 rounded-[var(--radius)] bg-raised p-5 shadow-sm">
            <p className="text-sm font-semibold text-ink-muted">{u.id}</p>
            <UnitForm v={u} />
            <DeleteButton kind="unit" id={u.id} />
          </li>
        ))}
      </ul>
      <section className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-indigo">Nova unidade</h2>
        <UnitForm />
      </section>
    </div>
  );
}
