import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { validateRegistration } from "@/lib/registration";
import { clientIp, json, publicOrigin, rateLimited, readJson } from "@/server/http";
import { JourneyError, registerJourney } from "@/server/journey";

const UUID = /^[0-9a-f-]{36}$/i;

/** US 1.4: cadastro → resultado (US 1.5) + código da roleta (US 1.6). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return json({ error: "journey_not_found" }, 404);
  if (rateLimited(`reg:${clientIp(req)}`, 60)) return json({ error: "rate_limited" }, 429);

  const body = await readJson(req);
  if (!body) return json({ error: "bad_request" }, 400);
  // Honeypot: campo invisível para pessoas; robôs costumam preencher.
  if (typeof body.website === "string" && body.website.trim() !== "")
    return json({ error: "bad_request" }, 400);

  const v = validateRegistration(body);
  if (!v.ok) return json({ error: "validation", fields: v.errors }, 422);

  const profileId = typeof body.profileId === "string" ? body.profileId : "";
  const needIds = Array.isArray(body.needIds) ? body.needIds.filter((x): x is string => typeof x === "string") : [];

  try {
    const result = await registerJourney(id, profileId, needIds, v.data);
    const eventSlug = typeof body.slug === "string" ? body.slug : "";
    // QR para o Operador: abre a validação já com o código (US 2.1).
    const validateUrl = `${publicOrigin(req)}/operador?c=${result.code}${eventSlug ? `&e=${encodeURIComponent(eventSlug)}` : ""}`;
    const qrSvg = await QRCode.toString(validateUrl, {
      type: "svg",
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#281060", light: "#ffffff" },
    });
    return json({ ...result, qrSvg });
  } catch (e) {
    if (e instanceof JourneyError) return json({ error: e.code }, e.code === "journey_not_found" ? 404 : 409);
    throw e;
  }
}
