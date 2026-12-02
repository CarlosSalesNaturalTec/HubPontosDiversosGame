/**
 * Motor de recomendação (RF-07, US 1.5).
 *
 * Função pura: usada no servidor (fonte da verdade, no cadastro) e no admin
 * (pré-visualização, RF-15). Não acessa banco nem rede.
 */

export type LinkType = "principal" | "complementar";

export interface SolutionRef {
  id: string;
  name: string;
  /** Ordem de exibição definida pelo Administrador (desempate). */
  displayOrder: number;
  unitIds: string[];
}

export interface NeedSolutionLink {
  needId: string;
  solutionId: string;
  type: LinkType;
}

export interface ScoredSolution {
  solution: SolutionRef;
  score: number;
  principalLinks: number;
}

export interface RecommendationResult {
  recommended: ScoredSolution[];
  alsoInterested: ScoredSolution[];
  /** Unidades das soluções recomendadas (exibidas no resultado e registradas na jornada, RF-09). */
  unitIds: string[];
}

export const MAX_RECOMMENDED = 5;
export const MAX_ALSO_INTERESTED = 3;
export const MAX_NEEDS = 3;

const POINTS: Record<LinkType, number> = { principal: 2, complementar: 1 };

export function recommend(
  selectedNeedIds: readonly string[],
  links: readonly NeedSolutionLink[],
  solutions: readonly SolutionRef[],
): RecommendationResult {
  const selected = new Set(selectedNeedIds);
  const byId = new Map(solutions.map((s) => [s.id, s]));
  const acc = new Map<string, ScoredSolution>();

  for (const link of links) {
    if (!selected.has(link.needId)) continue;
    const solution = byId.get(link.solutionId);
    if (!solution) continue; // solução inativa ou ausente do snapshot
    const entry = acc.get(solution.id) ?? { solution, score: 0, principalLinks: 0 };
    entry.score += POINTS[link.type];
    if (link.type === "principal") entry.principalLinks += 1;
    acc.set(solution.id, entry);
  }

  const ranked = [...acc.values()]
    .filter((s) => s.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.solution.displayOrder - b.solution.displayOrder ||
        a.solution.name.localeCompare(b.solution.name, "pt-BR"),
    );

  const recommended = ranked.filter((s) => s.principalLinks > 0).slice(0, MAX_RECOMMENDED);
  const chosen = new Set(recommended.map((s) => s.solution.id));
  const alsoInterested = ranked
    .filter((s) => !chosen.has(s.solution.id))
    .slice(0, MAX_ALSO_INTERESTED);

  const unitIds = [...new Set(recommended.flatMap((s) => s.solution.unitIds))];

  return { recommended, alsoInterested, unitIds };
}
