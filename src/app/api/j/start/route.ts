import type { NextRequest } from "next/server";
import { toPublic } from "@/lib/content";
import { getLatestVersion } from "@/server/content";
import { clientIp, json, rateLimited, readJson } from "@/server/http";
import { JourneyError, startJourney } from "@/server/journey";

/** US 1.1 C3: "Começar" registra a jornada como Iniciada. */
export async function POST(req: NextRequest) {
  if (rateLimited(`start:${clientIp(req)}`, 120)) return json({ error: "rate_limited" }, 429);
  const body = await readJson(req);
  const slug = typeof body?.slug === "string" ? body.slug : "";
  const mode = body?.mode === "tablet" ? "tablet" : "qr";
  try {
    const { journeyId, contentVersionId } = await startJourney(slug, mode);
    // Conteúdo mudou desde que a página abriu (ex.: tablet aberto há horas)? envia o novo.
    const content =
      body?.versionId !== contentVersionId ? toPublic((await getLatestVersion()).snapshot) : undefined;
    return json({ journeyId, versionId: contentVersionId, content });
  } catch (e) {
    if (e instanceof JourneyError) return json({ error: e.code }, 409);
    throw e;
  }
}
