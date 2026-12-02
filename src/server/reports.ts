/**
 * Relatórios de gestão (US 5.1, 5.2, 5.3).
 * Datas filtradas no fuso America/Bahia (horário dos eventos).
 */
import { type SQL, sql } from "drizzle-orm";
import { db } from "@/db";

export const TZ = "America/Bahia";

export interface ReportFilters {
  eventIds: string[];
  from?: string; // YYYY-MM-DD
  to?: string;
  includeTests: boolean;
  profileId?: string;
  unitId?: string;
  q?: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f-]{36}$/i;

export function parseFilters(sp: Record<string, string | string[] | undefined>): ReportFilters {
  const arr = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  return {
    eventIds: arr(sp.evento).filter((x) => UUID.test(x)),
    from: DATE.test(one(sp.de) ?? "") ? one(sp.de) : undefined,
    to: DATE.test(one(sp.ate) ?? "") ? one(sp.ate) : undefined,
    includeTests: one(sp.testes) === "1",
    profileId: one(sp.perfil)?.slice(0, 24),
    unitId: one(sp.unidade)?.slice(0, 24),
    q: one(sp.q)?.trim().slice(0, 120) || undefined,
  };
}

/** Condição sobre journey j + event e. */
function journeyWhere(f: ReportFilters, opts: { profile?: boolean; unit?: boolean } = {}): SQL {
  const parts: SQL[] = [sql`true`];
  if (!f.includeTests) parts.push(sql`e.is_test = false`);
  if (f.eventIds.length) parts.push(sql`j.event_id in (${sql.join(f.eventIds.map((id) => sql`${id}::uuid`), sql`, `)})`);
  if (f.from) parts.push(sql`j.started_at >= (${f.from}::date)::timestamp at time zone ${TZ}`);
  if (f.to) parts.push(sql`j.started_at < (${f.to}::date + 1)::timestamp at time zone ${TZ}`);
  if (opts.profile && f.profileId) parts.push(sql`j.profile_id = ${f.profileId}`);
  if (opts.unit && f.unitId) parts.push(sql`${f.unitId} = any(j.unit_ids)`);
  return sql.join(parts, sql` and `);
}

export interface Funnel {
  started: number;
  profile: number;
  needs: number;
  registered: number;
  result: number;
  completed: number;
  spins: number;
  avgSecondsToRegister: number | null;
}

export async function funnel(f: ReportFilters): Promise<Funnel> {
  const [r] = await db.execute<{
    started: number;
    profile: number;
    needs: number;
    registered: number;
    result: number;
    completed: number;
    avg_s: number | null;
  }>(sql`
    select count(*)::int as started,
           count(j.profile_at)::int as profile,
           count(j.needs_at)::int as needs,
           count(j.registered_at)::int as registered,
           count(j.result_at)::int as result,
           count(j.completed_at)::int as completed,
           avg(extract(epoch from j.registered_at - j.started_at))::float as avg_s
      from journey j join event e on e.id = j.event_id
     where ${journeyWhere(f)}`);
  // Giros validados: códigos de contatos com jornada no filtro.
  const [s] = await db.execute<{ spins: number }>(sql`
    select count(distinct sc.id)::int as spins
      from spin_code sc
     where sc.spun_at is not null
       and exists (select 1 from journey j join event e on e.id = j.event_id
                    where j.contact_id = sc.contact_id and ${journeyWhere(f)})`);
  return {
    started: r.started,
    profile: r.profile,
    needs: r.needs,
    registered: r.registered,
    result: r.result,
    completed: r.completed,
    spins: s.spins,
    avgSecondsToRegister: r.avg_s,
  };
}

export type Ranking = {
  id: string;
  name: string;
  count: number;
};

/** US 5.2 C1. Só jornadas com cadastro concluído. */
export async function distributions(f: ReportFilters) {
  const w = journeyWhere(f);
  const [profiles, needs, solutions, units] = await Promise.all([
    db.execute<Ranking>(sql`
      select j.profile_id as id, coalesce(p.name, j.profile_id) as name, count(*)::int as count
        from journey j join event e on e.id = j.event_id
        left join profile p on p.id = j.profile_id
       where j.registered_at is not null and ${w}
       group by 1, 2 order by 3 desc, 2`),
    db.execute<Ranking>(sql`
      select n.id, n.name, count(*)::int as count
        from journey j join event e on e.id = j.event_id
        cross join lateral unnest(j.need_ids) as x(need_id)
        join need n on n.id = x.need_id
       where j.registered_at is not null and ${w}
       group by 1, 2 order by 3 desc, 2 limit 20`),
    db.execute<Ranking>(sql`
      select s->>'id' as id, s->>'name' as name, count(*)::int as count
        from journey j join event e on e.id = j.event_id
        cross join lateral jsonb_array_elements(coalesce(j.result->'recommended', '[]'::jsonb)) s
       where j.registered_at is not null and coalesce((j.result->>'isPartner')::boolean, false) = false and ${w}
       group by 1, 2 order by 3 desc, 2 limit 20`),
    // Um contato conta uma vez por unidade (distinct contato × unidade).
    db.execute<Ranking>(sql`
      select u.id, u.name, count(distinct j.contact_id)::int as count
        from journey j join event e on e.id = j.event_id
        cross join lateral unnest(j.unit_ids) as x(unit_id)
        join business_unit u on u.id = x.unit_id
       where j.registered_at is not null and ${w}
       group by 1, 2 order by 3 desc, 2`),
  ]);
  return { profiles: [...profiles], needs: [...needs], solutions: [...solutions], units: [...units] };
}

/** Comparação lado a lado (US 5.2 C2). */
export async function compareEvents(f: ReportFilters, events: { id: string; name: string }[]) {
  return Promise.all(
    events.map(async (ev) => {
      const ff = { ...f, eventIds: [ev.id], includeTests: true };
      const [fun, dist] = await Promise.all([funnel(ff), distributions(ff)]);
      return { event: ev, funnel: fun, profiles: dist.profiles };
    }),
  );
}

// ─── Contatos (US 5.3) ──────────────────────────────────────────────────────

export interface ContactRow {
  contactId: string;
  name: string | null;
  email: string | null;
  whatsapp: string | null;
  organization: string | null;
  city: string | null;
  uf: string | null;
  marketingOptIn: boolean;
  eventName: string;
  isTest: boolean;
  registeredAt: Date;
  profileName: string | null;
  isPartner: boolean;
  needNames: string[];
  solutionNames: string[];
  unitNames: string[];
  partnershipTypes: string[];
  spunAt: Date | null;
  spinCode: string | null;
  journeys: number;
}

/**
 * Uma linha por contato e evento; perfil/necessidades/soluções da jornada
 * mais recente com cadastro concluído.
 */
export async function contactRows(f: ReportFilters, limit?: number): Promise<ContactRow[]> {
  const search = f.q
    ? sql`and (c.name ilike ${`%${f.q}%`} or c.email ilike ${`%${f.q}%`} or c.organization ilike ${`%${f.q}%`}
               or (${f.q.replace(/\D/g, "")} <> '' and c.whatsapp like ${`%${f.q.replace(/\D/g, "")}%`}))`
    : sql``;
  const rows = await db.execute<{
    contact_id: string;
    name: string | null;
    email: string | null;
    whatsapp: string | null;
    organization: string | null;
    city: string | null;
    uf: string | null;
    marketing_opt_in: boolean;
    event_name: string;
    is_test: boolean;
    registered_at: string;
    result: { profileName?: string; isPartner?: boolean; recommended?: { name: string }[]; partnershipTypes?: string[] } | null;
    need_names: string[] | null;
    unit_names: string[] | null;
    spun_at: string | null;
    code: string | null;
    journeys: number;
  }>(sql`
    with last as (
      select distinct on (j.contact_id) j.*
        from journey j join event e on e.id = j.event_id
       where j.registered_at is not null and j.contact_id is not null
         and ${journeyWhere(f, { profile: true, unit: true })}
       order by j.contact_id, j.registered_at desc
    )
    select c.id as contact_id, c.name, c.email, c.whatsapp, c.organization, c.city, c.uf,
           c.marketing_opt_in, e.name as event_name, e.is_test, l.registered_at, l.result,
           (select array_agg(n.name order by n.display_order) from need n where n.id = any(l.need_ids)) as need_names,
           (select array_agg(u.name order by u.display_order) from business_unit u where u.id = any(l.unit_ids)) as unit_names,
           sc.spun_at, sc.code,
           (select count(*)::int from journey jj where jj.contact_id = c.id and jj.registered_at is not null) as journeys
      from last l
      join contact c on c.id = l.contact_id
      join event e on e.id = l.event_id
      left join spin_code sc on sc.contact_id = c.id and sc.event_id = c.event_id
     where c.anonymized_at is null ${search}
     order by l.registered_at desc
     ${limit ? sql`limit ${limit}` : sql``}`);

  return rows.map((r) => ({
    contactId: r.contact_id,
    name: r.name,
    email: r.email,
    whatsapp: r.whatsapp,
    organization: r.organization,
    city: r.city,
    uf: r.uf,
    marketingOptIn: r.marketing_opt_in,
    eventName: r.event_name,
    isTest: r.is_test,
    registeredAt: new Date(r.registered_at),
    profileName: r.result?.profileName ?? null,
    isPartner: !!r.result?.isPartner,
    needNames: r.result?.isPartner ? [] : (r.need_names ?? []),
    solutionNames: r.result?.isPartner ? [] : (r.result?.recommended ?? []).map((s) => s.name),
    unitNames: r.unit_names ?? [],
    partnershipTypes: r.result?.partnershipTypes ?? [],
    spunAt: r.spun_at ? new Date(r.spun_at) : null,
    spinCode: r.code,
    journeys: r.journeys,
  }));
}

/** Histórico de jornadas de um contato (US 5.3 C3). */
export async function contactHistory(contactId: string) {
  return db.execute<{
    started_at: string;
    registered_at: string | null;
    completed_at: string | null;
    mode: string;
    result: { profileName?: string; title?: string; recommended?: { name: string }[]; partnershipTypes?: string[] } | null;
  }>(sql`
    select started_at, registered_at, completed_at, mode, result
      from journey where contact_id = ${contactId}::uuid order by started_at desc`);
}
