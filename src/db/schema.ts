/**
 * Esquema do banco (Cloud SQL PostgreSQL, southamerica-east1).
 * Ver docs/exploracao-tecnica.md §3.2.
 *
 * Conteúdo (perfis, necessidades, soluções, unidades) usa IDs legíveis vindos
 * da planilha de carga (P01, N01-01, S001, U01); itens criados no admin
 * recebem IDs com o mesmo prefixo.
 * Tipos de parceria = necessidades do perfil marcado como parceiro.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
const contentId = () => varchar("id", { length: 24 }).primaryKey();

export const linkTypeEnum = pgEnum("link_type", ["principal", "complementar"]);
export const eventStatusEnum = pgEnum("event_status", ["rascunho", "ativo", "encerrado"]);
export const roleEnum = pgEnum("user_role", ["admin", "operador"]);
export const journeyModeEnum = pgEnum("journey_mode", ["qr", "tablet"]);

// ─── Conteúdo editável ──────────────────────────────────────────────────────

export const businessUnit = pgTable("business_unit", {
  id: contentId(),
  name: varchar("name", { length: 80 }).notNull(),
  description: varchar("description", { length: 140 }),
  displayOrder: integer("display_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  updatedAt: updatedAt(),
});

export const profile = pgTable("profile", {
  id: contentId(),
  name: varchar("name", { length: 80 }).notNull(),
  description: varchar("description", { length: 140 }),
  title: varchar("title", { length: 40 }),
  titleDescription: varchar("title_description", { length: 280 }),
  isPartner: boolean("is_partner").notNull().default(false),
  displayOrder: integer("display_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  updatedAt: updatedAt(),
});

export const need = pgTable(
  "need",
  {
    id: contentId(),
    profileId: varchar("profile_id", { length: 24 })
      .notNull()
      .references(() => profile.id),
    name: varchar("name", { length: 140 }).notNull(),
    displayOrder: integer("display_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    updatedAt: updatedAt(),
  },
  (t) => [index("need_profile_idx").on(t.profileId)],
);

export const solution = pgTable("solution", {
  id: contentId(),
  name: varchar("name", { length: 80 }).notNull(),
  description: varchar("description", { length: 140 }),
  displayOrder: integer("display_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  updatedAt: updatedAt(),
});

export const solutionUnit = pgTable(
  "solution_unit",
  {
    solutionId: varchar("solution_id", { length: 24 })
      .notNull()
      .references(() => solution.id),
    unitId: varchar("unit_id", { length: 24 })
      .notNull()
      .references(() => businessUnit.id),
  },
  (t) => [primaryKey({ columns: [t.solutionId, t.unitId] })],
);

export const needSolution = pgTable(
  "need_solution",
  {
    needId: varchar("need_id", { length: 24 })
      .notNull()
      .references(() => need.id),
    solutionId: varchar("solution_id", { length: 24 })
      .notNull()
      .references(() => solution.id),
    type: linkTypeEnum("type").notNull(),
  },
  (t) => [primaryKey({ columns: [t.needId, t.solutionId] })],
);

export const uiText = pgTable("ui_text", {
  key: varchar("key", { length: 64 }).primaryKey(),
  screen: varchar("screen", { length: 60 }).notNull(),
  element: varchar("element", { length: 60 }).notNull(),
  value: text("value").notNull(),
  maxLength: integer("max_length").notNull(),
  updatedAt: updatedAt(),
});

export const setting = pgTable("setting", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: integer("value").notNull(),
});

/**
 * Snapshot imutável do conteúdo publicado (RF-13). Cada salvamento no admin
 * gera uma nova versão; a jornada guarda a versão vigente no seu início.
 */
export const contentVersion = pgTable("content_version", {
  id: uuid("id").primaryKey().defaultRandom(),
  snapshot: jsonb("snapshot").notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  publishedBy: uuid("published_by"),
});

// ─── Eventos, contatos, jornadas, roleta ────────────────────────────────────

export const event = pgTable(
  "event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: varchar("slug", { length: 40 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    location: varchar("location", { length: 120 }),
    startsOn: date("starts_on"),
    endsOn: date("ends_on"),
    status: eventStatusEnum("status").notNull().default("rascunho"),
    isTest: boolean("is_test").notNull().default(false),
    idleTimeoutSeconds: smallint("idle_timeout_seconds").notNull().default(90),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("event_slug_uq").on(t.slug)],
);

export const contact = pgTable(
  "contact",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => event.id),
    name: varchar("name", { length: 120 }),
    email: varchar("email", { length: 254 }),
    whatsapp: varchar("whatsapp", { length: 11 }),
    organization: varchar("organization", { length: 120 }),
    city: varchar("city", { length: 80 }),
    uf: varchar("uf", { length: 2 }),
    marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
    consentAt: timestamp("consent_at", { withTimezone: true }),
    anonymizedAt: timestamp("anonymized_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // D6: e-mail prevalece; WhatsApp é atualizado.
    uniqueIndex("contact_event_email_uq").on(t.eventId, t.email).where(sql`${t.email} is not null`),
    index("contact_event_whatsapp_idx").on(t.eventId, t.whatsapp),
  ],
);

export const journey = pgTable(
  "journey",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => event.id),
    contactId: uuid("contact_id").references(() => contact.id),
    contentVersionId: uuid("content_version_id")
      .notNull()
      .references(() => contentVersion.id),
    mode: journeyModeEnum("mode").notNull(),
    profileId: varchar("profile_id", { length: 24 }),
    needIds: varchar("need_ids", { length: 24 }).array(),
    /** Resultado calculado e congelado (soluções, pontuação, seções). */
    result: jsonb("result"),
    unitIds: varchar("unit_ids", { length: 24 }).array(),
    // Funil (US 5.1)
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    profileAt: timestamp("profile_at", { withTimezone: true }),
    needsAt: timestamp("needs_at", { withTimezone: true }),
    registeredAt: timestamp("registered_at", { withTimezone: true }),
    resultAt: timestamp("result_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("journey_event_started_idx").on(t.eventId, t.startedAt),
    index("journey_contact_idx").on(t.contactId),
  ],
);

export const spinCode = pgTable(
  "spin_code",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => event.id),
    contactId: uuid("contact_id")
      .notNull()
      .references(() => contact.id),
    code: varchar("code", { length: 6 }).notNull(),
    spunAt: timestamp("spun_at", { withTimezone: true }),
    spunBy: uuid("spun_by"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("spin_event_contact_uq").on(t.eventId, t.contactId),
    uniqueIndex("spin_event_code_uq").on(t.eventId, t.code),
  ],
);

/** Histórico de giros e desfazer (US 2.1 C5). */
export const spinLog = pgTable("spin_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  spinCodeId: uuid("spin_code_id")
    .notNull()
    .references(() => spinCode.id),
  action: varchar("action", { length: 16 }).notNull(), // 'registrado' | 'desfeito'
  operatorId: uuid("operator_id").notNull(),
  at: createdAt(),
});

// ─── Usuários, sessões e auditoria ──────────────────────────────────────────

export const appUser = pgTable(
  "app_user",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    role: roleEnum("role").notNull(),
    passwordHash: text("password_hash").notNull(),
    /** Senha definida pelo admin: obriga troca no primeiro acesso. */
    mustChangePassword: boolean("must_change_password").notNull().default(true),
    active: boolean("active").notNull().default(true),
    failedAttempts: smallint("failed_attempts").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("app_user_email_uq").on(t.email)],
);

export const session = pgTable(
  "session",
  {
    /** SHA-256 do token do cookie (o token em si nunca é gravado). */
    tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => appUser.id),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id"),
    action: varchar("action", { length: 64 }).notNull(),
    entity: varchar("entity", { length: 64 }).notNull(),
    entityId: varchar("entity_id", { length: 64 }),
    details: jsonb("details"),
    at: createdAt(),
  },
  (t) => [index("audit_at_idx").on(t.at)],
);
