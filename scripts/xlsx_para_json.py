"""Converte a planilha de carga inicial (US 3.3) em data/carga-inicial.json.

Uso: python3 -I scripts/xlsx_para_json.py data/Carga_Inicial_Game_HUB_Pontos_Diversos.xlsx data/carga-inicial.json
O JSON é a fonte versionada usada pelo seed (src/db/seed.ts) e pelos testes.
"""
import json
import sys

import openpyxl


def rows(wb, name):
    ws = wb[name]
    it = ws.iter_rows(values_only=True)
    header = [h for h in next(it)]
    out = []
    for r in it:
        if all(v is None for v in r):
            continue
        out.append({h: (v.strip() if isinstance(v, str) else v) for h, v in zip(header, r) if h})
    return out


def ativo(v):
    return str(v).strip().upper() == "SIM"


def main(src, dst):
    wb = openpyxl.load_workbook(src, data_only=True)
    data = {
        "unidades": [
            {"id": r["id"], "nome": r["nome"], "descricao": r["eixo_atuacao"], "ordem": int(r["ordem"])}
            for r in rows(wb, "unidades")
        ],
        "perfis": [
            {
                "id": r["id"],
                "nome": r["nome"],
                "descricao": r["descricao_curta"],
                "titulo": r["titulo"],
                "tituloDescricao": r["titulo_descricao"],
                "parceiro": r["tipo"] == "PARCEIRO",
                "ordem": int(r["ordem"]),
                "ativo": ativo(r["ativo"]),
            }
            for r in rows(wb, "perfis")
        ],
        "necessidades": [
            {"id": r["id"], "perfilId": r["perfil_id"], "nome": r["nome"], "ordem": int(r["ordem"]), "ativo": ativo(r["ativo"])}
            for r in rows(wb, "necessidades")
        ],
        "solucoes": [
            {"id": r["id"], "nome": r["nome"], "descricao": r.get("descricao_curta"), "ordem": int(r["ordem"]), "ativo": ativo(r["ativo"])}
            for r in rows(wb, "solucoes")
        ],
        "solucaoUnidade": [{"solucaoId": r["solucao_id"], "unidadeId": r["unidade_id"]} for r in rows(wb, "solucao_unidade")],
        "ligacoes": [
            {"necessidadeId": r["necessidade_id"], "solucaoId": r["solucao_id"], "tipo": r["tipo"].lower()}
            for r in rows(wb, "ligacoes")
        ],
        "textos": [
            {"chave": r["chave"], "tela": r["tela"], "elemento": r["elemento"], "texto": r["texto"], "limite": r["limite_caracteres"]}
            for r in rows(wb, "textos")
        ],
        "eventos": [
            {
                "id": r["id"], "nome": r["nome"], "local": r["local"],
                "inicio": r["data_inicio"], "fim": r["data_fim"],
                "status": r["status"].lower(), "teste": r["teste"] == "SIM",
            }
            for r in rows(wb, "eventos")
        ],
        "configuracoes": {r["chave"]: int(r["valor"]) for r in rows(wb, "configuracoes")},
        "cores": {r["token"]: r["hex"] for r in rows(wb, "cores")},
    }
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print({k: len(v) for k, v in data.items()})


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
