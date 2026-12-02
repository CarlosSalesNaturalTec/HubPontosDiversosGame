import { toPublic } from "@/lib/content";
import { getLatestVersion } from "./content";
import { getActiveEventBySlug } from "./journey";

/** Dados da página do visitante (SSR). null ⇒ evento indisponível. */
export async function loadEventPage(slug: string) {
  const [ev, latest] = await Promise.all([getActiveEventBySlug(slug), getLatestVersion()]);
  return {
    event: ev ? { name: ev.name, idleSeconds: ev.idleTimeoutSeconds } : null,
    versionId: latest.id,
    content: toPublic(latest.snapshot),
  };
}
