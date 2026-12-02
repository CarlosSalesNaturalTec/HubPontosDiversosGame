/**
 * Snapshot de conteúdo (RF-13): fotografia imutável do conteúdo ativo,
 * gravada em content_version a cada publicação. A jornada usa sempre a
 * versão vigente no seu início.
 */
import type { LinkType, NeedSolutionLink, SolutionRef } from "./recommendation";

export interface RawContent {
  units: { id: string; name: string; description?: string | null; displayOrder?: number; active: boolean }[];
  profiles: {
    id: string;
    name: string;
    description: string | null;
    title: string | null;
    titleDescription: string | null;
    isPartner: boolean;
    displayOrder: number;
    active: boolean;
  }[];
  needs: { id: string; profileId: string; name: string; displayOrder: number; active: boolean }[];
  solutions: {
    id: string;
    name: string;
    description: string | null;
    displayOrder: number;
    active: boolean;
  }[];
  solutionUnits: { solutionId: string; unitId: string }[];
  links: { needId: string; solutionId: string; type: LinkType }[];
  texts: { key: string; value: string }[];
  settings: { key: string; value: number }[];
}

export interface PublicProfile {
  id: string;
  name: string;
  description: string | null;
  title: string | null;
  titleDescription: string | null;
  isPartner: boolean;
}
export interface PublicNeed {
  id: string;
  profileId: string;
  name: string;
}

/** Parte do snapshot enviada ao navegador antes do cadastro (sem unidades). */
export interface PublicSnapshot {
  profiles: PublicProfile[];
  needs: PublicNeed[];
  texts: Record<string, string>;
  settings: Record<string, number>;
}

export interface PublicUnit {
  id: string;
  name: string;
  description: string | null;
}

export interface ContentSnapshot extends PublicSnapshot {
  /** Unidades ativas, na ordem de exibição (ausente em versões antigas). */
  units?: PublicUnit[];
  solutions: (SolutionRef & { description: string | null })[];
  links: NeedSolutionLink[];
}

const byOrder = <T extends { displayOrder: number; id: string }>(a: T, b: T) =>
  a.displayOrder - b.displayOrder || a.id.localeCompare(b.id);

export function buildSnapshot(raw: RawContent): ContentSnapshot {
  const activeUnits = new Set(raw.units.filter((u) => u.active).map((u) => u.id));
  const activeSolutions = raw.solutions.filter((s) => s.active).sort(byOrder);
  const solutionIds = new Set(activeSolutions.map((s) => s.id));
  const profiles = raw.profiles.filter((p) => p.active).sort(byOrder);
  const profileIds = new Set(profiles.map((p) => p.id));
  const needs = raw.needs.filter((n) => n.active && profileIds.has(n.profileId)).sort(byOrder);
  const needIds = new Set(needs.map((n) => n.id));

  return {
    profiles: profiles.map(({ id, name, description, title, titleDescription, isPartner }) => ({
      id,
      name,
      description,
      title,
      titleDescription,
      isPartner,
    })),
    needs: needs.map(({ id, profileId, name }) => ({ id, profileId, name })),
    units: raw.units
      .filter((u) => u.active)
      .map((u) => ({ ...u, displayOrder: u.displayOrder ?? 0 }))
      .sort(byOrder)
      .map((u) => ({ id: u.id, name: u.name, description: u.description ?? null })),
    solutions: activeSolutions.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      displayOrder: s.displayOrder,
      unitIds: raw.solutionUnits
        .filter((su) => su.solutionId === s.id && activeUnits.has(su.unitId))
        .map((su) => su.unitId),
    })),
    links: raw.links.filter((l) => needIds.has(l.needId) && solutionIds.has(l.solutionId)),
    texts: Object.fromEntries(raw.texts.map((t) => [t.key, t.value])),
    settings: Object.fromEntries(raw.settings.map((s) => [s.key, s.value])),
  };
}

export function toPublic(s: ContentSnapshot): PublicSnapshot {
  return { profiles: s.profiles, needs: s.needs, texts: s.texts, settings: s.settings };
}

/** RF-14: erros de consistência do conteúdo (vazio = ok). */
export function validateContent(raw: RawContent): string[] {
  const errors: string[] = [];
  const activeSol = new Set(raw.solutions.filter((s) => s.active).map((s) => s.id));
  const activeUnits = new Set(raw.units.filter((u) => u.active).map((u) => u.id));

  for (const n of raw.needs.filter((n) => n.active)) {
    const ok = raw.links.some(
      (l) => l.needId === n.id && l.type === "principal" && activeSol.has(l.solutionId),
    );
    if (!ok)
      errors.push(`Necessidade "${n.name}": toda necessidade ativa precisa de ao menos uma solução principal`);
  }
  for (const p of raw.profiles.filter((p) => p.active)) {
    if (!raw.needs.some((n) => n.active && n.profileId === p.id))
      errors.push(`Perfil "${p.name}": perfil ativo precisa de ao menos uma necessidade ativa`);
  }
  for (const s of raw.solutions) {
    if (!raw.solutionUnits.some((su) => su.solutionId === s.id && activeUnits.has(su.unitId)))
      errors.push(`Solução "${s.name}": precisa de ao menos uma unidade de negócio`);
  }
  return errors;
}
