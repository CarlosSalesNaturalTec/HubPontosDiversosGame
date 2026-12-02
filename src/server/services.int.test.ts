/**
 * Testes de integração com Postgres real.
 *   TEST_DATABASE_URL=postgres://.../travessia_test npm run test:int
 * (o script migra e carrega o banco de teste antes)
 */
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const d = url ? describe : describe.skip;

type Mods = {
  journey: typeof import("./journey");
  spin: typeof import("./spin");
  reports: typeof import("./reports");
  db: typeof import("@/db");
  schema: typeof import("@/db/schema");
  pw: typeof import("./password");
};
let m: Mods;
let operatorA: string;
let operatorB: string;
let eventId: string;
let otherEventId: string;

const reg = (over: Partial<Record<string, unknown>> = {}) => ({
  name: "Ana Souza",
  email: "ana@empresa.com.br",
  whatsapp: "71992118045",
  organization: "Empresa X",
  city: "Salvador",
  uf: "BA" as const,
  consent: true as const,
  marketingOptIn: false,
  ...over,
});

d("serviços (integração)", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    m = {
      journey: await import("./journey"),
      spin: await import("./spin"),
      reports: await import("./reports"),
      db: await import("@/db"),
      schema: await import("@/db/schema"),
      pw: await import("./password"),
    };
    const { db } = m.db;
    const s = m.schema;
    const { sql } = await import("drizzle-orm");
    await db.execute(sql`truncate spin_log, spin_code, journey, contact, session, audit_log cascade`);
    await db.execute(sql`delete from app_user where email like '%@teste.local'`);
    await db.execute(sql`delete from event where slug like 'int-%'`);
    const hash = await m.pw.hashPassword("senha-teste");
    const ops = await db
      .insert(s.appUser)
      .values([
        { name: "Op A", email: "a@teste.local", role: "operador", passwordHash: hash },
        { name: "Op B", email: "b@teste.local", role: "operador", passwordHash: hash },
      ])
      .returning({ id: s.appUser.id });
    [operatorA, operatorB] = ops.map((o) => o.id);
    const evs = await db
      .insert(s.event)
      .values([
        { slug: "int-evento", name: "Int", status: "ativo" },
        { slug: "int-outro", name: "Int 2", status: "ativo" },
        { slug: "int-rascunho", name: "Int 3", status: "rascunho" },
      ])
      .returning({ id: s.event.id });
    [eventId, otherEventId] = evs.map((e) => e.id);
  });

  it("recusa jornada em evento em rascunho (US 1.1 C2)", async () => {
    await expect(m.journey.startJourney("int-rascunho", "qr")).rejects.toMatchObject({
      code: "event_unavailable",
    });
  });

  it("jornada completa: briefing P02 → resultado, código e unidades internas", async () => {
    const { journeyId } = await m.journey.startJourney("int-evento", "qr");
    await m.journey.markProgress(journeyId, "profile");
    const r = await m.journey.registerJourney(journeyId, "P02", ["N02-01"], reg());
    expect(r.title).toBe("Líder de Cultura Inclusiva");
    expect(r.recommended.length).toBeGreaterThan(0);
    expect(r.code).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
    expect(r.alreadySpun).toBe(false);
    // RF-09: unidades indicadas ao visitante = unidades das soluções recomendadas
    const { eq } = await import("drizzle-orm");
    const [stored] = await m.db.db
      .select({ unitIds: m.schema.journey.unitIds })
      .from(m.schema.journey)
      .where(eq(m.schema.journey.id, journeyId));
    expect(r.units.length).toBeGreaterThan(0);
    expect(r.units.map((u) => u.id).sort()).toEqual([...(stored.unitIds ?? [])].sort());

    // Reenvio idempotente (retry após queda de conexão)
    const again = await m.journey.registerJourney(journeyId, "P02", ["N02-01"], reg());
    expect(again.code).toBe(r.code);
  });

  it("mesmo contato no mesmo evento recebe o mesmo código (US 1.6 C3); WhatsApp sozinho também identifica", async () => {
    const a = await m.journey.startJourney("int-evento", "tablet");
    const r1 = await m.journey.registerJourney(a.journeyId, "P01", ["N01-01"], reg());
    const b = await m.journey.startJourney("int-evento", "tablet");
    const r2 = await m.journey.registerJourney(
      b.journeyId,
      "P01",
      ["N01-02"],
      reg({ email: "ana.nova@empresa.com.br" }),
    );
    expect(r2.code).toBe(r1.code);
  });

  it("novo evento gera novo código (US 1.6 C4)", async () => {
    const a = await m.journey.startJourney("int-evento", "qr");
    const r1 = await m.journey.registerJourney(a.journeyId, "P01", ["N01-01"], reg({ email: "x@y.com", whatsapp: "11999990000" }));
    const b = await m.journey.startJourney("int-outro", "qr");
    const r2 = await m.journey.registerJourney(b.journeyId, "P01", ["N01-01"], reg({ email: "x@y.com", whatsapp: "11999990000" }));
    expect(r2.code).not.toBe(r1.code);
  });

  it("valida escolhas: necessidade de outro perfil ou mais de 3 é recusada", async () => {
    const { journeyId } = await m.journey.startJourney("int-evento", "qr");
    await expect(m.journey.registerJourney(journeyId, "P01", ["N02-01"], reg())).rejects.toMatchObject({
      code: "invalid_choice",
    });
    await expect(
      m.journey.registerJourney(journeyId, "P01", ["N01-01", "N01-02", "N01-03", "N01-04"], reg()),
    ).rejects.toMatchObject({ code: "invalid_choice" });
  });

  it("perfil parceiro: sem soluções, com tipos de parceria", async () => {
    const { journeyId } = await m.journey.startJourney("int-evento", "qr");
    const r = await m.journey.registerJourney(journeyId, "P10", ["N10-01", "N10-02"], reg({ email: "p@p.com", whatsapp: "71900000000" }));
    expect(r.isPartner).toBe(true);
    expect(r.title).toBe("Parceiro(a) Estratégico(a)");
    expect(r.recommended).toEqual([]);
    expect(r.partnershipTypes).toEqual(["Estabelecer uma parceria institucional", "Patrocinar programas e projetos"]);
  });

  it("roleta: giro único com operadores simultâneos, desfazer e outro evento (US 2.1)", async () => {
    const { journeyId } = await m.journey.startJourney("int-evento", "qr");
    const r = await m.journey.registerJourney(journeyId, "P03", ["N03-01"], reg({ email: "giro@t.com", whatsapp: "71911112222" }));

    expect(await m.spin.lookupSpin(otherEventId, r.code, operatorA)).toEqual({ status: "not_found" });
    const avail = await m.spin.lookupSpin(eventId, r.code.toLowerCase(), operatorA);
    expect(avail).toMatchObject({ status: "available", name: "Ana Souza" });

    const [x, y] = await Promise.all([
      m.spin.registerSpin(eventId, r.code, operatorA),
      m.spin.registerSpin(eventId, r.code, operatorB),
    ]);
    expect([x.registered, y.registered].filter(Boolean)).toHaveLength(1);
    const winner = x.registered ? operatorA : operatorB;
    const loser = x.registered ? operatorB : operatorA;
    expect((x.registered ? y : x).lookup).toMatchObject({ status: "used", canUndo: false });

    expect((await m.spin.undoSpin(eventId, r.code, loser)).undone).toBe(false);
    expect((await m.spin.undoSpin(eventId, r.code, winner)).undone).toBe(true);
    expect((await m.spin.lookupSpin(eventId, r.code, winner)).status).toBe("available");

    await m.spin.registerSpin(eventId, r.code, winner);
    const j2 = await m.journey.startJourney("int-evento", "qr");
    const again = await m.journey.registerJourney(j2.journeyId, "P03", ["N03-02"], reg({ email: "giro@t.com", whatsapp: "71911112222" }));
    expect(again.code).toBe(r.code);
    expect(again.alreadySpun).toBe(true);
  });

  it("relatórios: funil, distribuição e contatos refletem as jornadas (US 5.1–5.3)", async () => {
    const f = { eventIds: [eventId], includeTests: false };
    const fun = await m.reports.funnel(f);
    expect(fun.started).toBeGreaterThan(0);
    expect(fun.registered).toBeLessThanOrEqual(fun.started);
    expect(fun.spins).toBe(1);
    const none = await m.reports.funnel({ eventIds: [eventId], includeTests: false, from: "2000-01-01", to: "2000-01-02" });
    expect(none.started).toBe(0);

    const dist = await m.reports.distributions(f);
    expect(dist.profiles.map((p) => p.id)).toContain("P02");
    expect(dist.units.length).toBeGreaterThan(0);

    const rows = await m.reports.contactRows(f);
    const giro = rows.find((r) => r.email === "giro@t.com")!;
    expect(giro.spunAt).not.toBeNull();
    expect(giro.journeys).toBe(2);
    const partner = rows.find((r) => r.email === "p@p.com")!;
    expect(partner.isPartner).toBe(true);
    expect(partner.solutionNames).toEqual([]);
    expect(partner.partnershipTypes).toHaveLength(2);
    expect(await m.reports.contactRows({ ...f, q: "71911112222" })).toHaveLength(1);
    expect(await m.reports.contactRows({ ...f, profileId: "P10" })).toHaveLength(1);
  });
});
