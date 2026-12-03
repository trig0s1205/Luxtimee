#!/usr/bin/env bash
# pg_dump de DIRECT_URL de ~/luxtimee-staging/.env solamente.
# El archivo NO se llama luxtimee-*.dump (ese glob lo usa el backup de producción).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/vps/staging/lib.sh
source "${ROOT}/lib.sh"

staging_require_dir
ENV_FILE="$(staging_root)/.env"
DIRECT_URL="$(grep -E '^DIRECT_URL=' "$ENV_FILE" | cut -d= -f2- || true)"
[[ -n "$DIRECT_URL" ]] || staging_die "DIRECT_URL vacío"
[[ "$DIRECT_URL" == postgresql://* || "$DIRECT_URL" == postgres://* ]] \
  || staging_die "DIRECT_URL debe empezar con postgresql://"
if [[ "$DIRECT_URL" == *"localhost"* || "$DIRECT_URL" == *"127.0.0.1"* || "$DIRECT_URL" == *"host.docker.internal"* ]]; then
  [[ "${ALLOW_LOCAL_DB:-}" == "1" ]] \
    || staging_die "DIRECT_URL parece local. Solo para pruebas: ALLOW_LOCAL_DB=1 bash ./backup-staging.sh"
  printf 'AVISO: backup contra base LOCAL (ALLOW_LOCAL_DB=1).\n' >&2
fi

PG_IMAGE="${PG_IMAGE:-postgres:17-alpine}"
BACKUP_DIR="${HOME}/backups"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP="$(date -u +%Y-%m-%d-%H%M)"
OUT="${BACKUP_DIR}/staging-luxtimee-${STAMP}.dump"
case "$(basename "$OUT")" in
  luxtimee-*.dump) staging_die "Nombre de dump peligroso. Abortado." ;;
esac

run_pg() {
  docker run --rm \
    --user "$(id -u):$(id -g)" \
    -e HOME=/tmp \
    "$@"
}

printf 'Comprobando conexión (SHOW server_version)…\n'
if ! run_pg -e PGPASSWORD_UNUSED=1 "$PG_IMAGE" \
  psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -tAc 'SHOW server_version;' ; then
  cat >&2 <<'EOF'
No se pudo conectar. Causas frecuentes:
  - DIRECT_URL usa transaction pooler (debe ser Direct o Session, puerto 5432)
  - El host es solo IPv6 y el contenedor no tiene IPv6: usa Session pooler (IPv4)
  - Contraseña mal codificada en la URL (%24 para $, %40 para @, etc.)
  - El proyecto Supabase de staging está pausado
EOF
  exit 1
fi

printf 'Generando dump de staging…\n'
run_pg -v "${BACKUP_DIR}:/backups" "$PG_IMAGE" \
  pg_dump "$DIRECT_URL" -Fc --no-owner --no-privileges -f "/backups/staging-luxtimee-${STAMP}.dump"
chmod 600 "$OUT"

SIZE="$(wc -c <"$OUT" | tr -d ' ')"
if [[ "$SIZE" -lt 1 ]]; then
  staging_die "El dump está vacío."
fi

printf 'OK %s (%s bytes)\n' "$OUT" "$SIZE"
printf 'Este archivo no coincide con el glob luxtimee-*.dump de producción.\n'
