#!/usr/bin/env bash
# Siembra datos falsos. Exige CONFIRM_STAGING_SEED=SI en el entorno del comando.
# Uso: CONFIRM_STAGING_SEED=SI bash ./seed-staging.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/vps/staging/lib.sh
source "${ROOT}/lib.sh"

[[ "${CONFIRM_STAGING_SEED:-}" == "SI" ]] || staging_die "Falta CONFIRM_STAGING_SEED=SI"
staging_refuse_prod_compose
staging_require_dir
cd "$(staging_root)"
staging_ensure_network_key

app="$(staging_env_get APP_ENV)"
[[ "$app" == "staging" ]] || staging_die "APP_ENV en .env de staging no es staging"
folder="$(staging_env_get CLOUDINARY_FOLDER)"
printf '%s' "$folder" | grep -qi 'staging' || staging_die "CLOUDINARY_FOLDER sin staging"

printf 'Esto crea usuarios @example.test en la base de STAGING.\n'
docker compose run --rm --no-deps \
  -e CONFIRM_STAGING_SEED=SI \
  --entrypoint node staging-api dist/staging/run-seed.js
printf 'Seed de staging terminado. Producción no se tocó.\n'
