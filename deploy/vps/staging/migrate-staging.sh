#!/usr/bin/env bash
# migrate-staging.sh status|deploy
# Confirmación: MIGRAR-STAGING (no basta con MIGRAR).
# Exige un dump staging-luxtimee-*.dump de las últimas 2 horas.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/vps/staging/lib.sh
source "${ROOT}/lib.sh"

staging_refuse_prod_compose
staging_require_dir
cd "$(staging_root)"

CMD="${1:-}"
[[ "$CMD" == "status" || "$CMD" == "deploy" ]] || staging_die "Uso: bash ./migrate-staging.sh status|deploy"

PRISMA_CMD='./node_modules/.bin/prisma'
run_prisma() {
  local sub="$1"
  docker compose run --rm --no-deps --entrypoint sh staging-api -c \
    "${PRISMA_CMD} migrate ${sub} --schema prisma/schema.prisma"
}

if [[ "$CMD" == "status" ]]; then
  staging_ensure_network_key
  run_prisma status
  exit 0
fi

LATEST_DUMP="$(find "${HOME}/backups" -name 'staging-luxtimee-*.dump' -mmin -120 2>/dev/null | sort | tail -n 1 || true)"
[[ -n "$LATEST_DUMP" ]] || staging_die "No hay staging-luxtimee-*.dump de las últimas 2 horas. Corre bash ./backup-staging.sh primero."
case "$(basename "$LATEST_DUMP")" in
  luxtimee-*.dump) staging_die "Ese nombre es de un dump de producción. Abortado." ;;
esac

printf 'Backup reciente de staging: %s\n' "$LATEST_DUMP"
printf '\n--- Estado actual ---\n'
staging_ensure_network_key
run_prisma status || true
printf '\nImagen: %s\n' "$(staging_env_get API_IMAGE)"
if ! true 2>/dev/null </dev/tty; then
  staging_die "Se necesita una terminal (/dev/tty). Ejemplo: ssh -t deploy@<IP>"
fi
printf 'Escribe MIGRAR-STAGING para continuar: '
read -r confirm </dev/tty
[[ "$confirm" == "MIGRAR-STAGING" ]] || staging_die "Abortado."

run_prisma deploy
printf '\n--- Estado final ---\n'
run_prisma status
printf '\nEsto no migró la base de producción.\n'
