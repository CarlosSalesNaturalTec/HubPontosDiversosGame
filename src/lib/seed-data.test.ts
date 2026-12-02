import { describe, expect, it } from "vitest";
import { buildSnapshot, validateContent } from "./content";
import { recommend } from "./recommendation";
import { carga, cargaToRaw } from "./seed-data";

const raw = cargaToRaw();

describe("carga inicial (US 3.3)", () => {
  it("confere os totais do PRD: 10 perfis, 6 unidades, 85 necessidades, 195 ligações", () => {
    expect(raw.profiles).toHaveLength(10);
    expect(raw.units).toHaveLength(6);
    expect(raw.needs).toHaveLength(85);
    expect(raw.links).toHaveLength(195);
    expect(raw.profiles.every((p) => p.active)).toBe(true);
    expect(raw.needs.every((n) => n.active)).toBe(true);
  });

  it("respeita as regras de consistência RF-14", () => {
    expect(validateContent(raw)).toEqual([]);
  });

  it("tem integridade referencial", () => {
    const ids = (xs: { id: string }[]) => new Set(xs.map((x) => x.id));
    const p = ids(raw.profiles), n = ids(raw.needs), s = ids(raw.solutions), u = ids(raw.units);
    for (const x of raw.needs) expect(p.has(x.profileId)).toBe(true);
    for (const x of raw.links) expect(n.has(x.needId) && s.has(x.solutionId)).toBe(true);
    for (const x of raw.solutionUnits) expect(s.has(x.solutionId) && u.has(x.unitId)).toBe(true);
  });

  it("tem exatamente um perfil parceiro com título 'Parceiro(a) Estratégico(a)'", () => {
    const partners = raw.profiles.filter((x) => x.isPartner);
    expect(partners).toHaveLength(1);
    expect(partners[0].title).toBe("Parceiro(a) Estratégico(a)");
  });

  it("respeita limites de tamanho (título 40, descrição 140) e dos textos", () => {
    for (const x of raw.profiles) {
      expect((x.title ?? "").length).toBeLessThanOrEqual(40);
      expect((x.description ?? "").length).toBeLessThanOrEqual(140);
    }
    for (const t of carga.textos) expect(t.texto.length).toBeLessThanOrEqual(t.limite);
  });

  it("reproduz o exemplo de referência do briefing (US 1.5, Cenário 2)", () => {
    const snap = buildSnapshot(raw);
    const p02 = snap.profiles.find((x) => x.name === "Empresa que quer qualificar suas equipes")!;
    const need = snap.needs.find(
      (x) => x.profileId === p02.id && x.name === "Qualificar equipes para lidar com diversidade e inclusão",
    )!;
    const r = recommend([need.id], snap.links, snap.solutions);
    const rec = r.recommended.map((x) => x.solution.name);
    const also = r.alsoInterested.map((x) => x.solution.name);
    expect(rec).toEqual(expect.arrayContaining(["Formação de equipes", "Jornada de Diversidade e Inclusão"]));
    expect(also).toEqual(expect.arrayContaining(["Formação de lideranças", "Diagnóstico organizacional"]));
  });
});
