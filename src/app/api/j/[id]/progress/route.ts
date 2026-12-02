import type { NextRequest } from "next/server";
import { json } from "@/server/http";
import { markProgress, type ProgressStep } from "@/server/journey";

const STEPS = new Set<ProgressStep>(["profile", "needs", "result", "completed"]);
const UUID = /^[0-9a-f-]{36}$/i;

/** Marcos do funil, enviados por sendBeacon (corpo text/plain). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let step: unknown;
  try {
    step = JSON.parse(await req.text())?.step;
  } catch {
    step = undefined;
  }
  if (!UUID.test(id) || !STEPS.has(step as ProgressStep)) return json({ ok: false }, 400);
  await markProgress(id, step as ProgressStep);
  return json({ ok: true });
}
