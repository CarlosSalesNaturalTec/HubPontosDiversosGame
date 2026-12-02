import { asc } from "drizzle-orm";
import { TextForm } from "@/components/admin/content-forms";
import { db } from "@/db";
import { uiText } from "@/db/schema";

export default async function TextsPage() {
  const texts = await db.select().from(uiText).orderBy(asc(uiText.screen), asc(uiText.key));
  const screens = [...new Set(texts.map((t) => t.screen))];
  return (
    <div className="grid gap-6">
      {screens.map((screen) => (
        <section key={screen} className="rounded-[var(--radius)] bg-raised p-5 shadow-sm">
          <h2 className="mb-4 text-xl font-semibold text-indigo">{screen}</h2>
          <div className="grid gap-6">
            {texts
              .filter((t) => t.screen === screen)
              .map((t) => (
                <div key={t.key}>
                  {t.value.includes("[A SER FORNECIDO") && (
                    <p className="mb-2 text-sm font-semibold text-danger">Pendente: substitua antes de ativar o evento.</p>
                  )}
                  <TextForm k={t.key} label={t.element} value={t.value} max={t.maxLength} />
                </div>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
