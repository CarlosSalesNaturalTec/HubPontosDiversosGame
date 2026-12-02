import { describe, expect, it } from "vitest";
import { recommend, type NeedSolutionLink, type SolutionRef } from "./recommendation";

const sol = (id: string, displayOrder: number, unitIds = ["u1"]): SolutionRef => ({
  id,
  name: id,
  displayOrder,
  unitIds,
});

describe("recommend", () => {
  // Cenário 2 da US 1.5 (exemplo do briefing), com ligações sintéticas
  // equivalentes até a carga da planilha oficial.
  it("reproduz o exemplo de referência do briefing", () => {
    const solutions = [
      sol("Formação de equipes", 1, ["educacao"]),
      sol("Jornada de Diversidade e Inclusão", 2, ["educacao", "consultoria"]),
      sol("Formação de lideranças", 3, ["educacao"]),
      sol("Diagnóstico organizacional", 4, ["consultoria"]),
    ];
    const need = "Qualificar equipes para lidar com diversidade e inclusão";
    const links: NeedSolutionLink[] = [
      { needId: need, solutionId: "Formação de equipes", type: "principal" },
      { needId: need, solutionId: "Jornada de Diversidade e Inclusão", type: "principal" },
      { needId: need, solutionId: "Formação de lideranças", type: "complementar" },
      { needId: need, solutionId: "Diagnóstico organizacional", type: "complementar" },
    ];
    const r = recommend([need], links, solutions);
    expect(r.recommended.map((s) => s.solution.id)).toEqual([
      "Formação de equipes",
      "Jornada de Diversidade e Inclusão",
    ]);
    expect(r.alsoInterested.map((s) => s.solution.id)).toEqual([
      "Formação de lideranças",
      "Diagnóstico organizacional",
    ]);
    expect(r.unitIds.sort()).toEqual(["consultoria", "educacao"]);
  });

  it("soma 2 por principal e 1 por complementar entre necessidades", () => {
    const solutions = [sol("A", 1), sol("B", 2)];
    const links: NeedSolutionLink[] = [
      { needId: "n1", solutionId: "A", type: "complementar" },
      { needId: "n2", solutionId: "A", type: "complementar" },
      { needId: "n3", solutionId: "A", type: "principal" },
      { needId: "n1", solutionId: "B", type: "principal" },
    ];
    const r = recommend(["n1", "n2", "n3"], links, solutions);
    expect(r.recommended.map((s) => [s.solution.id, s.score])).toEqual([
      ["A", 4],
      ["B", 2],
    ]);
  });

  it("solução só com ligações complementares nunca entra em Recomendado", () => {
    const solutions = [sol("A", 1), sol("B", 2)];
    const links: NeedSolutionLink[] = [
      { needId: "n1", solutionId: "A", type: "complementar" },
      { needId: "n2", solutionId: "A", type: "complementar" },
      { needId: "n3", solutionId: "A", type: "complementar" },
      { needId: "n1", solutionId: "B", type: "principal" },
    ];
    const r = recommend(["n1", "n2", "n3"], links, solutions);
    expect(r.recommended.map((s) => s.solution.id)).toEqual(["B"]);
    expect(r.alsoInterested.map((s) => s.solution.id)).toEqual(["A"]);
  });

  it("limita a 5 recomendadas e 3 complementares; excedentes de principal caem para a segunda seção", () => {
    const solutions = Array.from({ length: 10 }, (_, i) => sol(`S${i}`, i));
    const links: NeedSolutionLink[] = solutions.map((s) => ({
      needId: "n1",
      solutionId: s.id,
      type: "principal",
    }));
    const r = recommend(["n1"], links, solutions);
    expect(r.recommended.map((s) => s.solution.id)).toEqual(["S0", "S1", "S2", "S3", "S4"]);
    expect(r.alsoInterested.map((s) => s.solution.id)).toEqual(["S5", "S6", "S7"]);
  });

  it("desempata pela ordem de exibição do Administrador", () => {
    const solutions = [sol("Z", 1), sol("A", 2)];
    const links: NeedSolutionLink[] = [
      { needId: "n1", solutionId: "A", type: "principal" },
      { needId: "n1", solutionId: "Z", type: "principal" },
    ];
    expect(recommend(["n1"], links, solutions).recommended.map((s) => s.solution.id)).toEqual([
      "Z",
      "A",
    ]);
  });

  it("ignora necessidades não selecionadas e soluções fora do snapshot", () => {
    const links: NeedSolutionLink[] = [
      { needId: "n1", solutionId: "inativa", type: "principal" },
      { needId: "n2", solutionId: "A", type: "principal" },
    ];
    const r = recommend(["n1"], links, [sol("A", 1)]);
    expect(r.recommended).toEqual([]);
    expect(r.alsoInterested).toEqual([]);
  });
});
