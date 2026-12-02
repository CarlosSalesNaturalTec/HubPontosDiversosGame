import { BrandDots } from "@/components/brand";
import { Journey } from "@/components/visitor/journey";
import { loadEventPage } from "@/server/event-page";

export async function EventView({ slug, mode }: { slug: string; mode: "qr" | "tablet" }) {
  const { event, versionId, content } = await loadEventPage(slug);
  if (!event) {
    // US 1.1 C2: nada é registrado.
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-6">
        <BrandDots />
        <h1 className="font-display text-3xl font-semibold text-indigo">Travessia de Conexões</h1>
        <p className="text-lg text-ink-muted">{content.texts.evento_indisponivel}</p>
      </main>
    );
  }
  return (
    <Journey
      slug={slug}
      eventName={event.name}
      mode={mode}
      idleSeconds={event.idleSeconds}
      versionId={versionId}
      content={content}
    />
  );
}
