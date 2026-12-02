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

Banco local:
```bash
docker run -d --name pg -e POSTGRES_PASSWORD=dev -p 5432:5432 postgres:16
export DATABASE_URL=postgres://postgres:dev@localhost:5432/postgres
npm run db:migrate
ADMIN_EMAIL=voce@exemplo.com ADMIN_NAME="Seu Nome" npm run db:seed   # imprime a senha provisória
npm run dev
```
Rotas: `/e/homologacao` (visitante), `/e/homologacao/tablet`, `/operador`, `/admin`, `/login`.

Testes de integração (Postgres real): `TEST_DATABASE_URL=postgres://.../travessia_test npm run test:int`

### Conteúdo inicial
`data/Carga_Inicial_Game_HUB_Pontos_Diversos.xlsx` → `data/carga-inicial.json`:
```bash
python3 scripts/xlsx_para_json.py data/Carga_Inicial_Game_HUB_Pontos_Diversos.xlsx data/carga-inicial.json
```
Depois da carga, o conteúdo é editado pela área administrativa.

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
4. Merge em `main` ⇒ CI, migrações (Cloud Run Job `travessia-migrate`) e deploy. URL pública: `https://travessia-<hash>.southamerica-east1.run.app` (sem domínio próprio no MVP).
5. Carga inicial e primeiro admin (uma vez):
   ```bash
   gcloud run jobs deploy travessia-seed --image <imagem do último deploy> --region southamerica-east1 \
     --service-account travessia-run@$PROJECT_ID.iam.gserviceaccount.com \
     --set-cloudsql-instances $PROJECT_ID:southamerica-east1:travessia-pg \
     --set-secrets DATABASE_URL=database-url:latest \
     --set-env-vars ADMIN_EMAIL=...,ADMIN_NAME=... \
     --command node --args dist-scripts/seed.mjs
   gcloud run jobs execute travessia-seed --region southamerica-east1 --wait
   ```
   A senha provisória do admin aparece no log da execução (Cloud Logging).
6. Dia de evento: `gcloud run services update travessia --region southamerica-east1 --min-instances=1`.
