# Travessia de Conexões — HUB Pontos Diversos

Game de qualificação de visitantes para eventos do HUB Pontos Diversos.
Requisitos: [`docs/prd_final.md`](docs/prd_final.md) · Decisões técnicas: [`docs/exploracao-tecnica.md`](docs/exploracao-tecnica.md)

## Stack
Next.js 15 (App Router, TypeScript) · Tailwind 4 · Motion · Drizzle ORM · PostgreSQL 16 (Cloud SQL) · Cloud Run · região `southamerica-east1`.

## Desenvolvimento
```bash
npm ci
npm run dev          # http://localhost:3000
npm test             # motor de recomendação, código da roleta, contraste da paleta
npm run typecheck
npm run lint
```

Banco local (opcional):
```bash
docker run -d --name pg -e POSTGRES_PASSWORD=dev -p 5432:5432 postgres:16
export DATABASE_URL=postgres://postgres:dev@localhost:5432/postgres
npm run db:migrate
```

## Estrutura
```
src/app/              rotas (visitante /e/[slug], /operador, /admin — Ondas 1–2)
src/lib/recommendation.ts   motor de recomendação (RF-07), função pura
src/lib/spin-code.ts        código da roleta (RF-10)
src/db/schema.ts            modelo de dados
drizzle/                    migrações SQL
infra/gcp-bootstrap.sh      provisionamento GCP (uma vez)
.github/workflows/          CI + deploy no Cloud Run (push em main)
```

## Infraestrutura GCP
1. Criar o projeto e vincular faturamento.
2. `PROJECT_ID=... GITHUB_REPO=CarlosSalesNaturalTec/HubPontosDiversosGame ./infra/gcp-bootstrap.sh`
3. Copiar as variáveis impressas pelo script para *GitHub → Settings → Secrets and variables → Actions → Variables*.
4. Merge em `main` ⇒ deploy automático. URL pública: `https://travessia-<hash>-rj.a.run.app` (sem domínio próprio no MVP).
