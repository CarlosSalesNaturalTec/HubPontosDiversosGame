/**
 * Jornada do visitante (US 1.1–1.6). O navegador recebe o conteúdo público
 * uma vez; o servidor só registra início, marcos do funil e o cadastro.
 */
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { businessUnit, contact, event, journey, spinCode } from "@/db/schema";
import { recommend } from "@/lib/recommendation";
import type { Registration } from "@/lib/registration";
import { generateSpinCode } from "@/lib/spin-code";
import { getLatestVersion, getVersion } from "./content";

export type JourneyMode = "qr" | "tablet";

export interface VisitorSolution {
  id: string;
  name: string;
  description: string | null;
}

export interface VisitorUnit {
  id: string;
  name: string;
  description: string | null;
}

/** O que o visitante vê após o cadastro. */
export interface VisitorResult {
  journeyId: string;
  profileName: string;
  title: string | null;
  titleDescription: string | null;
  isPartner: boolean;
  recommended: VisitorSolution[];
  alsoInterested: VisitorSolution[];
  /** Unidades do Hub indicadas (das soluções recomendadas). */
  units: VisitorUnit[];
  partnershipTypes: string[];
  firstName: string;
  code: string;
  alreadySpun: boolean;
}

/** Guardado em journey.result (inclui pontuações para auditoria/relatórios). */
interface StoredResult {
  profileName: string;
  title: string | null;
  titleDescription: string | null;
  isPartner: boolean;
  recommended: (VisitorSolution & { score: number })[];
  alsoInterested: (VisitorSolution & { score: number })[];
  /** Ausente em resultados gravados antes desta versão. */
  units?: VisitorUnit[];
  partnershipTypes: string[];
}

export class JourneyError extends Error {
  constructor(
    public code: "event_unavailable" | "journey_not_found" | "invalid_choice",
    message = code,
  ) {
    super(message);
  }
}

export async function getActiveEventBySlug(slug: string) {
  const [e] = await db.select().from(event).where(eq(event.slug, slug)).limit(1);
  return e && e.status === "ativo" ? e : null;
}

export async function startJourney(slug: string, mode: JourneyMode) {
  const e = await getActiveEventBySlug(slug);
  if (!e) throw new JourneyError("event_unavailable");
  const { id: versionId } = await getLatestVersion();
  const [j] = await db
    .insert(journey)
    .values({ eventId: e.id, contentVersionId: versionId, mode })
    .returning({ id: journey.id });
  return { journeyId: j.id, contentVersionId: versionId };
}

export type ProgressStep = "profile" | "needs" | "result" | "completed";
const stepColumn = {
  profile: journey.profileAt,
  needs: journey.needsAt,
  result: journey.resultAt,
  completed: journey.completedAt,
} as const;
const stepKey = {
  profile: "profileAt",
  needs: "needsAt",
  result: "resultAt",
  completed: "completedAt",
} as const;

/** Marco do funil: grava só a primeira vez (idempotente). */
export async function markProgress(journeyId: string, step: ProgressStep) {
  await db
    .update(journey)
    .set({ [stepKey[step]]: sql`now()` })
    .where(and(eq(journey.id, journeyId), isNull(stepColumn[step])));
}

const firstName = (name: string | null) => (name ?? "").trim().split(/\s+/)[0] ?? "";

function toVisitor(
  journeyId: string,
  stored: StoredResult,
  c: { name: string | null },
  sc: { code: string; spunAt: Date | null },
): VisitorResult {
  const strip = ({ id, name, description }: VisitorSolution) => ({ id, name, description });
  return {
    journeyId,
    profileName: stored.profileName,
    title: stored.title,
    titleDescription: stored.titleDescription,
    isPartner: stored.isPartner,
    recommended: stored.isPartner ? [] : stored.recommended.map(strip),
    alsoInterested: stored.isPartner ? [] : stored.alsoInterested.map(strip),
    units: stored.isPartner ? [] : (stored.units ?? []),
    partnershipTypes: stored.partnershipTypes,
    firstName: firstName(c.name),
    code: sc.code,
    alreadySpun: sc.spunAt !== null,
  };
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** D6: e-mail prevalece; se só o WhatsApp coincidir, atualiza esse contato. */
async function upsertContact(tx: Tx, eventId: string, data: Registration) {
  const values = {
    name: data.name,
    email: data.email,
    whatsapp: data.whatsapp,
    organization: data.organization,
    city: data.city,
    uf: data.uf,
    marketingOptIn: data.marketingOptIn,
    consentAt: new Date(),
    updatedAt: new Date(),
  };
  const [byEmail] = await tx
    .select({ id: contact.id })
    .from(contact)
    .where(and(eq(contact.eventId, eventId), eq(contact.email, data.email)))
    .for("update")
    .limit(1);
  if (byEmail) {
    await tx.update(contact).set(values).where(eq(contact.id, byEmail.id));
    return byEmail.id;
  }
  const [byPhone] = await tx
    .select({ id: contact.id })
    .from(contact)
    .where(and(eq(contact.eventId, eventId), eq(contact.whatsapp, data.whatsapp)))
    .for("update")
    .limit(1);
  if (byPhone) {
    await tx.update(contact).set(values).where(eq(contact.id, byPhone.id));
    return byPhone.id;
  }
  // Corrida com o mesmo e-mail: o índice único resolve; a outra transação atualiza.
  const [created] = await tx
    .insert(contact)
    .values({ eventId, ...values })
    .onConflictDoUpdate({
      target: [contact.eventId, contact.email],
      targetWhere: sql`${contact.email} is not null`,
      set: values,
    })
    .returning({ id: contact.id });
  return created.id;
}

async function ensureSpinCode(tx: Tx, eventId: string, contactId: string) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const inserted = await tx
      .insert(spinCode)
      .values({ eventId, contactId, code: generateSpinCode() })
      .onConflictDoNothing()
      .returning({ code: spinCode.code, spunAt: spinCode.spunAt });
    if (inserted[0]) return inserted[0];
    const [existing] = await tx
      .select({ code: spinCode.code, spunAt: spinCode.spunAt })
      .from(spinCode)
      .where(and(eq(spinCode.eventId, eventId), eq(spinCode.contactId, contactId)));
    if (existing) return existing; // US 1.6 C3: mesmo código
    // senão: colisão de código no evento — tenta outro
  }
  throw new Error("Não foi possível gerar um código único");
}

export async function registerJourney(
  journeyId: string,
  profileId: string,
  needIds: string[],
  data: Registration,
): Promise<VisitorResult> {
  return db.transaction(async (tx) => {
    const [j] = await tx
      .select({
        id: journey.id,
        eventId: journey.eventId,
        contentVersionId: journey.contentVersionId,
        registeredAt: journey.registeredAt,
        contactId: journey.contactId,
        result: journey.result,
        eventStatus: event.status,
      })
      .from(journey)
      .innerJoin(event, eq(event.id, journey.eventId))
      .where(eq(journey.id, journeyId))
      .for("update", { of: journey })
      .limit(1);
    if (!j) throw new JourneyError("journey_not_found");

    // Reenvio (retry após queda de conexão): devolve o mesmo resultado.
    if (j.registeredAt && j.contactId && j.result) {
      const [c] = await tx.select({ name: contact.name }).from(contact).where(eq(contact.id, j.contactId));
      const sc = await ensureSpinCode(tx, j.eventId, j.contactId);
      return toVisitor(j.id, j.result as StoredResult, c, sc);
    }
    if (j.eventStatus !== "ativo") throw new JourneyError("event_unavailable");

    const snap = await getVersion(j.contentVersionId);
    const prof = snap.profiles.find((p) => p.id === profileId);
    const uniqueNeeds = [...new Set(needIds)];
    const validNeeds = new Set(snap.needs.filter((n) => n.profileId === profileId).map((n) => n.id));
    const maxNeeds = snap.settings.max_necessidades ?? 3;
    if (
      !prof ||
      uniqueNeeds.length < 1 ||
      uniqueNeeds.length > maxNeeds ||
      !uniqueNeeds.every((id) => validNeeds.has(id))
    )
      throw new JourneyError("invalid_choice");

    const rec = recommend(uniqueNeeds, snap.links, snap.solutions);
    const view = (s: (typeof rec.recommended)[number]) => ({
      id: s.solution.id,
      name: s.solution.name,
      description: snap.solutions.find((x) => x.id === s.solution.id)?.description ?? null,
      score: s.score,
    });
    // Unidades das soluções recomendadas, na ordem de exibição do admin.
    // Snapshots publicados antes desta versão não trazem as unidades: lê da tabela.
    const allUnits =
      snap.units ??
      (await tx
        .select({ id: businessUnit.id, name: businessUnit.name, description: businessUnit.description })
        .from(businessUnit)
        .orderBy(businessUnit.displayOrder, businessUnit.id));
    const units = allUnits
      .filter((u) => rec.unitIds.includes(u.id))
      .map(({ id, name, description }) => ({ id, name, description }));
    const needName = new Map(snap.needs.map((n) => [n.id, n.name]));
    const stored: StoredResult = {
      profileName: prof.name,
      title: prof.title,
      titleDescription: prof.titleDescription,
      isPartner: prof.isPartner,
      recommended: rec.recommended.map(view),
      alsoInterested: rec.alsoInterested.map(view),
      units,
      partnershipTypes: prof.isPartner ? uniqueNeeds.map((id) => needName.get(id) ?? id) : [],
    };

    const contactId = await upsertContact(tx, j.eventId, data);
    const sc = await ensureSpinCode(tx, j.eventId, contactId);

    await tx
      .update(journey)
      .set({
        contactId,
        profileId,
        needIds: uniqueNeeds,
        result: stored,
        unitIds: rec.unitIds,
        profileAt: sql`coalesce(${journey.profileAt}, now())`,
        needsAt: sql`coalesce(${journey.needsAt}, now())`,
        registeredAt: sql`now()`,
      })
      .where(eq(journey.id, j.id));

    return toVisitor(j.id, stored, { name: data.name }, sc);
  });
}
