/**
 * Lê data/carga-inicial.json (gerado de data/Carga_Inicial_*.xlsx por
 * scripts/xlsx_para_json.py) e converte para RawContent.
 */
import carga from "../../data/carga-inicial.json";
import type { RawContent } from "./content";

export type Carga = typeof carga;
export { carga };

export function cargaToRaw(c: Carga = carga): RawContent {
  return {
    units: c.unidades.map((u) => ({
      id: u.id,
      name: u.nome,
      description: u.descricao ?? null,
      displayOrder: u.ordem,
      active: true,
    })),
    profiles: c.perfis.map((p) => ({
      id: p.id,
      name: p.nome,
      description: p.descricao,
      title: p.titulo,
      titleDescription: p.tituloDescricao,
      isPartner: p.parceiro,
      displayOrder: p.ordem,
      active: p.ativo,
    })),
    needs: c.necessidades.map((n) => ({
      id: n.id,
      profileId: n.perfilId,
      name: n.nome,
      displayOrder: n.ordem,
      active: n.ativo,
    })),
    solutions: c.solucoes.map((s) => ({
      id: s.id,
      name: s.nome,
      description: s.descricao ?? null,
      displayOrder: s.ordem,
      active: s.ativo,
    })),
    solutionUnits: c.solucaoUnidade.map((x) => ({ solutionId: x.solucaoId, unitId: x.unidadeId })),
    links: c.ligacoes.map((l) => ({
      needId: l.necessidadeId,
      solutionId: l.solucaoId,
      type: l.tipo as "principal" | "complementar",
    })),
    texts: c.textos.map((t) => ({ key: t.chave, value: t.texto })),
    settings: Object.entries(c.configuracoes).map(([key, value]) => ({ key, value })),
  };
}
