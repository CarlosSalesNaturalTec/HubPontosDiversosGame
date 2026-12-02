/**
 * Carga inicial (US 3.3): conteúdo da planilha, eventos e primeiro admin.
 * Idempotente: não sobrescreve conteúdo já carregado (use --force para recarregar
 * conteúdo antes de existir qualquer jornada).
 *
 *   ADMIN_EMAIL=... ADMIN_NAME=... [ADMIN_PASSWORD=...] npm run db:seed
 */
import { sql } from "drizzle-orm";
import { db } from "./index";
import {
  appUser,
  businessUnit,
  event,
  need,
  needSolution,
  profile,
  setting,
  solution,
  solutionUnit,
  uiText,
} from "./schema";
import { carga, cargaToRaw } from "../lib/seed-data";
import { publishContent } from "../server/content";
import { generateTempPassword, hashPassword } from "../server/password";

const force = process.argv.includes("--force");

function brDate(s: string): string {
  const [d, m, y] = s.split("/");
  return `${y}-${m}-${d}`;
}

function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

async function main() {
  const raw = cargaToRaw();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(profile);

  if (n === 0 || force) {
    await db.transaction(async (tx) => {
      if (force) {
        const [{ j }] = await tx.execute<{ j: number }>(sql`select count(*)::int as j from journey`);
        if (j > 0) throw new Error("Já existem jornadas: recarga bloqueada. Edite pelo admin.");
        await tx.execute(
          sql`truncate need_solution, solution_unit, need, solution, profile, business_unit, ui_text, setting, content_version cascade`,
        );
      }
      await tx.insert(businessUnit).values(
        carga.unidades.map((u) => ({ id: u.id, name: u.nome, description: u.descricao, displayOrder: u.ordem })),
      );
      await tx.insert(profile).values(raw.profiles);
      await tx.insert(need).values(raw.needs);
      await tx.insert(solution).values(raw.solutions);
      await tx.insert(solutionUnit).values(raw.solutionUnits);
      await tx.insert(needSolution).values(raw.links);
      await tx.insert(uiText).values(
        carga.textos.map((t) => ({
          key: t.chave,
          screen: t.tela,
          element: t.elemento,
          value: t.texto,
          maxLength: t.limite,
        })),
      );
      await tx.insert(setting).values(raw.settings);
      const v = await publishContent(tx, null);
      console.log(`✔ Conteúdo carregado e publicado (versão ${v})`);
    });
  } else {
    console.log("• Conteúdo já existe — mantido.");
  }

  for (const e of carga.eventos) {
    const slug = e.teste ? "homologacao" : slugify(`evento-${e.inicio.replace(/\//g, "-")}`);
    await db
      .insert(event)
      .values({
        slug,
        name: e.nome,
        location: e.local,
        startsOn: brDate(e.inicio),
        endsOn: brDate(e.fim),
        status: e.teste ? "ativo" : "rascunho",
        isTest: e.teste,
        idleTimeoutSeconds: carga.configuracoes.tablet_inatividade_segundos,
      })
      .onConflictDoNothing();
  }
  console.log("✔ Eventos garantidos (homologação ativa como evento de teste)");

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (email) {
    const password = process.env.ADMIN_PASSWORD || generateTempPassword();
    const inserted = await db
      .insert(appUser)
      .values({
        name: process.env.ADMIN_NAME || "Administrador",
        email,
        role: "admin",
        passwordHash: await hashPassword(password),
        mustChangePassword: !process.env.ADMIN_PASSWORD,
      })
      .onConflictDoNothing()
      .returning({ id: appUser.id });
    if (inserted.length)
      console.log(
        `✔ Admin ${email} criado${process.env.ADMIN_PASSWORD ? "" : ` — senha provisória: ${password}`}`,
      );
    else console.log(`• Admin ${email} já existe.`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
