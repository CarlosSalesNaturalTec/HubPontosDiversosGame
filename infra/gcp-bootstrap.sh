#!/usr/bin/env bash
# Provisiona a infraestrutura GCP da Travessia de Conexões (Onda 0).
# Executar UMA vez, autenticado como proprietário do projeto:
#   PROJECT_ID=meu-projeto GITHUB_REPO=org/repo ./infra/gcp-bootstrap.sh
# Idempotente na medida do possível (comandos "create" falham se já existir).
set -euo pipefail

: "${PROJECT_ID:?defina PROJECT_ID}"
: "${GITHUB_REPO:?defina GITHUB_REPO (ex.: CarlosSalesNaturalTec/HubPontosDiversosGame)}"
REGION="${REGION:-southamerica-east1}"         # São Paulo — dados no Brasil (RNF-08)
SQL_INSTANCE="${SQL_INSTANCE:-travessia-pg}"
SQL_TIER="${SQL_TIER:-db-g1-small}"
SQL_HA="${SQL_HA:-ZONAL}"                       # REGIONAL = alta disponibilidade
DB_NAME="travessia"
DB_USER="travessia_app"

gcloud config set project "$PROJECT_ID"
PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"

echo "▶ APIs"
gcloud services enable run.googleapis.com sqladmin.googleapis.com \
  artifactregistry.googleapis.com secretmanager.googleapis.com \
  cloudscheduler.googleapis.com iamcredentials.googleapis.com recaptchaenterprise.googleapis.com

echo "▶ Artifact Registry"
gcloud artifacts repositories create travessia --repository-format=docker --location="$REGION" || true

echo "▶ Cloud SQL (Postgres 16, backups diários + PITR, 7 dias)"
gcloud sql instances create "$SQL_INSTANCE" \
  --database-version=POSTGRES_16 --edition=ENTERPRISE --tier="$SQL_TIER" \
  --region="$REGION" --availability-type="$SQL_HA" \
  --storage-type=SSD --storage-size=10 --storage-auto-increase \
  --backup-start-time=05:00 --enable-point-in-time-recovery --retained-backups-count=7 \
  --maintenance-window-day=SUN --maintenance-window-hour=6 || true
gcloud sql databases create "$DB_NAME" --instance="$SQL_INSTANCE" || true
DB_PASS="$(openssl rand -base64 24 | tr -d '/+=')"
gcloud sql users create "$DB_USER" --instance="$SQL_INSTANCE" --password="$DB_PASS" || \
  gcloud sql users set-password "$DB_USER" --instance="$SQL_INSTANCE" --password="$DB_PASS"
CONN="$PROJECT_ID:$REGION:$SQL_INSTANCE"

echo "▶ Secret Manager (DATABASE_URL via socket do conector Cloud SQL)"
printf 'postgres://%s:%s@localhost/%s?host=/cloudsql/%s' "$DB_USER" "$DB_PASS" "$DB_NAME" "$CONN" |
  gcloud secrets create database-url --data-file=- --replication-policy=user-managed --locations="$REGION" 2>/dev/null ||
  printf 'postgres://%s:%s@localhost/%s?host=/cloudsql/%s' "$DB_USER" "$DB_PASS" "$DB_NAME" "$CONN" |
  gcloud secrets versions add database-url --data-file=-

echo "▶ Contas de serviço"
gcloud iam service-accounts create travessia-run --display-name="Travessia runtime" || true
gcloud iam service-accounts create travessia-deploy --display-name="Travessia deploy (GitHub)" || true
RUN_SA="travessia-run@$PROJECT_ID.iam.gserviceaccount.com"
DEPLOY_SA="travessia-deploy@$PROJECT_ID.iam.gserviceaccount.com"

# Contas recém-criadas levam alguns segundos para propagar no IAM: repete com espera.
retry() {
  local n
  for n in 1 2 3 4 5 6 7 8 9 10; do
    "$@" && return 0
    echo "  … aguardando propagação do IAM (tentativa $n/10)" >&2
    sleep 10
  done
  echo "✖ falhou: $*" >&2
  return 1
}
for sa in "$RUN_SA" "$DEPLOY_SA"; do
  retry gcloud iam service-accounts describe "$sa" >/dev/null 2>&1
done

for role in roles/cloudsql.client roles/secretmanager.secretAccessor roles/recaptchaenterprise.agent; do
  retry gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$RUN_SA" --role="$role" --condition=None >/dev/null
done
for role in roles/run.admin roles/artifactregistry.writer; do
  retry gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$DEPLOY_SA" --role="$role" --condition=None >/dev/null
done
retry gcloud iam service-accounts add-iam-policy-binding "$RUN_SA" \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/iam.serviceAccountUser >/dev/null

echo "▶ Workload Identity Federation (GitHub Actions sem chave JSON)"
gcloud iam workload-identity-pools create github --location=global --display-name="GitHub" || true
gcloud iam workload-identity-pools providers create-oidc github \
  --location=global --workload-identity-pool=github \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='$GITHUB_REPO'" || true
retry gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/$GITHUB_REPO" >/dev/null

cat <<EOF

✔ Pronto. Configure no GitHub (Settings → Secrets and variables → Actions → Variables):
  GCP_PROJECT_ID   = $PROJECT_ID
  GCP_WIF_PROVIDER = projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/providers/github
  GCP_DEPLOY_SA    = $DEPLOY_SA
  GCP_RUNTIME_SA   = $RUN_SA
  GCP_SQL_INSTANCE = $CONN

Dias de evento (sem cold start):
  gcloud run services update travessia --region $REGION --min-instances=1
Depois do evento:
  gcloud run services update travessia --region $REGION --min-instances=0
EOF
