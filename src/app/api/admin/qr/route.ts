import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";
import { db } from "@/db";
import { event } from "@/db/schema";
import { apiUser } from "@/server/auth";
import { publicOrigin } from "@/server/http";

/** QR code do evento para impressão em alta resolução (US 4.1 C1). */
export async function GET(req: NextRequest) {
  if (!(await apiUser(["admin"]))) return new NextResponse("Não autorizado", { status: 401 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const mode = req.nextUrl.searchParams.get("mode") === "tablet" ? "tablet" : "visitante";
  const format = req.nextUrl.searchParams.get("format") === "svg" ? "svg" : "png";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Evento não encontrado", { status: 404 });
  const [e] = await db.select({ slug: event.slug }).from(event).where(eq(event.id, id)).limit(1);
  if (!e) return new NextResponse("Evento não encontrado", { status: 404 });

  const url = `${publicOrigin(req)}/e/${e.slug}${mode === "tablet" ? "/tablet" : ""}`;
  const opts = { margin: 2, errorCorrectionLevel: "Q" as const, color: { dark: "#281060", light: "#ffffff" } };
  const filename = `qr-${e.slug}-${mode}.${format}`;
  const headers = { "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" };

  if (format === "svg") {
    const svg = await QRCode.toString(url, { ...opts, type: "svg" });
    return new NextResponse(svg, { headers: { ...headers, "Content-Type": "image/svg+xml" } });
  }
  const png = await QRCode.toBuffer(url, { ...opts, width: 2048 });
  return new NextResponse(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } });
}
