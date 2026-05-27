#!/usr/bin/env bash
#
# Apply migrations in lexical order, then seed demo data if the DB is empty.
# Idempotent — already-applied migrations are tracked in schema_migrations.

set -euo pipefail

# Load .env from repo root if present
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
if [[ -f "${REPO_ROOT}/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${REPO_ROOT}/.env"
  set +a
fi

PG_HOST="${POSTGRES_HOST:-localhost}"
PG_PORT="${POSTGRES_PORT:-5432}"
PG_DB="${POSTGRES_DB:-orchestrator}"
PG_USER="${POSTGRES_USER:-orchestrator}"
PG_PASSWORD="${POSTGRES_PASSWORD:-change_me_local}"

export PGPASSWORD="${PG_PASSWORD}"
PSQL=(psql -h "${PG_HOST}" -p "${PG_PORT}" -U "${PG_USER}" -d "${PG_DB}" -v ON_ERROR_STOP=1 --quiet)

# Ensure tracking table exists
"${PSQL[@]}" -c "CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW());" >/dev/null

MIGRATIONS_DIR="${SCRIPT_DIR}/migrations"
SEEDS_DIR="${SCRIPT_DIR}/seeds"

echo "[apply-migrations] applying migrations from ${MIGRATIONS_DIR}"
for f in "${MIGRATIONS_DIR}"/*.sql; do
  version="$(basename "${f}" .sql)"
  already="$("${PSQL[@]}" -tA -c "SELECT 1 FROM schema_migrations WHERE version='${version}'")"
  if [[ "${already}" == "1" ]]; then
    echo "  [skip] ${version}"
    continue
  fi
  echo "  [apply] ${version}"
  "${PSQL[@]}" -f "${f}"
  "${PSQL[@]}" -c "INSERT INTO schema_migrations (version) VALUES ('${version}')" >/dev/null
done

# Seed only if there are no tenants yet
TENANT_COUNT="$("${PSQL[@]}" -tA -c "SELECT count(*) FROM tenants")"
if [[ "${TENANT_COUNT}" == "0" ]]; then
  echo "[apply-migrations] seeding demo data"
  "${PSQL[@]}" -f "${SEEDS_DIR}/demo.sql"
  cat <<EOF

----------------------------------------------------------------
  Demo data seeded.

  Login:    owner@demo.local
  Password: demo-password
----------------------------------------------------------------
EOF
else
  echo "[apply-migrations] tenants table not empty, skipping seed"
fi

echo "[apply-migrations] done"
