import ExcelJS from "exceljs";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { formatWhatsapp } from "@/lib/registration";
import { apiUser } from "@/server/auth";
import { contactRows, parseFilters, TZ } from "@/server/reports";

const dt = (d: Date) => d.toLocaleString("pt-BR", { timeZone: TZ, dateStyle: "short", timeStyle: "short" });

/** Exportação de contatos (US 5.3 C1) com rastreabilidade (C2). */
export async function GET(req: NextRequest) {
  const user = await apiUser(["admin"]);
  if (!user) return new NextResponse("Não autorizado", { status: 401 });
  const filters = parseFilters(Object.fromEntries(
    [...new Set(req.nextUrl.searchParams.keys())].map((k) => {
      const all = req.nextUrl.searchParams.getAll(k);
      return [k, all.length > 1 ? all : all[0]];
    }),
  ));
  const rows = await contactRows(filters);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Travessia de Conexões";
  const ws = wb.addWorksheet("Contatos", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Nome", key: "name", width: 28 },
    { header: "E-mail", key: "email", width: 30 },
    { header: "WhatsApp", key: "whatsapp", width: 18 },
    { header: "Organização", key: "organization", width: 28 },
    { header: "Cidade", key: "city", width: 18 },
    { header: "UF", key: "uf", width: 6 },
    { header: "Aceita comunicações", key: "optIn", width: 12 },
    { header: "Evento", key: "event", width: 28 },
    { header: "Data/hora do cadastro", key: "at", width: 18 },
    { header: "Perfil", key: "profile", width: 34 },
    { header: "Necessidades escolhidas", key: "needs", width: 50 },
    { header: "Soluções principais", key: "solutions", width: 50 },
    { header: "Unidades envolvidas", key: "units", width: 36 },
    { header: "Tipo de parceria", key: "partnership", width: 40 },
    { header: "Situação do giro", key: "spin", width: 24 },
    { header: "Código", key: "code", width: 10 },
    { header: "Jornadas no evento", key: "journeys", width: 10 },
  ];
  for (const r of rows) {
    ws.addRow({
      name: r.name,
      email: r.email,
      whatsapp: r.whatsapp ? formatWhatsapp(r.whatsapp) : "",
      organization: r.organization,
      city: r.city,
      uf: r.uf,
      optIn: r.marketingOptIn ? "Sim" : "Não",
      event: r.eventName + (r.isTest ? " (teste)" : ""),
      at: dt(r.registeredAt),
      profile: r.profileName,
      needs: r.needNames.join("; "),
      solutions: r.solutionNames.join("; "),
      units: r.unitNames.join("; "),
      partnership: r.partnershipTypes.join("; "),
      spin: r.spunAt ? `Validado em ${dt(r.spunAt)}` : "Não validado",
      code: r.spinCode,
      journeys: r.journeys,
    });
  }
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF281060" } };
  header.alignment = { vertical: "middle", wrapText: true };
  ws.autoFilter = { from: "A1", to: { row: 1, column: ws.columns.length } };

  await db.insert(auditLog).values({
    userId: user.id,
    action: "exportar_contatos",
    entity: "contact",
    details: { filters, total: rows.length },
  });

  const buf = await wb.xlsx.writeBuffer();
  const stamp = new Date().toLocaleDateString("sv-SE", { timeZone: TZ });
  return new NextResponse(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="contatos-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
