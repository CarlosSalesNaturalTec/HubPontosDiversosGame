import type { NextRequest } from "next/server";
import { apiUser } from "@/server/auth";
import { json, readJson } from "@/server/http";
import { lookupSpin, registerSpin, undoSpin } from "@/server/spin";

const UUID = /^[0-9a-f-]{36}$/i;

/** Operador: consultar / registrar / desfazer giro (US 2.1). */
export async function POST(req: NextRequest) {
  const user = await apiUser(["admin", "operador"]);
  if (!user) return json({ error: "unauthorized" }, 401);
  const body = await readJson(req);
  const eventId = typeof body?.eventId === "string" && UUID.test(body.eventId) ? body.eventId : null;
  const code = typeof body?.code === "string" ? body.code : "";
  if (!eventId || !code) return json({ error: "bad_request" }, 400);

  switch (body?.action) {
    case "lookup":
      return json({ lookup: await lookupSpin(eventId, code, user.id) });
    case "register":
      return json(await registerSpin(eventId, code, user.id));
    case "undo":
      return json(await undoSpin(eventId, code, user.id));
    default:
      return json({ error: "bad_request" }, 400);
  }
}
