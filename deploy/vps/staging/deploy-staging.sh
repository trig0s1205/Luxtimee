#!/usr/bin/env bash
# deploy-staging.sh <tag>|start|stop
# Solo el proyecto ~/luxtimee-staging. No reinicia luxtimee-api-1 ni Caddy.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/vps/staging/lib.sh
source "${ROOT}/lib.sh"

staging_refuse_prod_compose
staging_require_dir
cd "$(staging_root)"

ACTION="${1:-}"
[[ -n "$ACTION" ]] || staging_die "Uso: bash ./deploy-staging.sh <tag>|start|stop"

if [[ "$ACTION" == "stop" ]]; then
  docker compose stop staging-api
  printf 'Staging API detenida. Producción no se tocó.\n'
  exit 0
fi

if [[ "$ACTION" == "start" ]]; then
  staging_ensure_network_key
  docker compose up -d staging-api
  printf 'Staging API arrancada (sin cambiar la imagen).\n'
  exit 0
fi

TAG="$ACTION"
[[ "$TAG" == sha-* || "$TAG" == local-* || "$TAG" == ghcr.io/* ]] \
  || staging_die "El tag debe empezar por sha-, local- o ser una referencia ghcr.io/…"

ENV_FILE=".env"
if [[ "$TAG" == ghcr.io/* ]]; then
  NEW_IMAGE="$TAG"
elif [[ "$TAG" == local-* ]]; then
  NEW_IMAGE="luxtimee-api:${TAG}"
else
  NEW_IMAGE="ghcr.io/trig0s1205/luxtimee-api:${TAG}"
fi

tmp="$(mktemp)"
awk -v img="$NEW_IMAGE" '
  BEGIN{done=0}
  /^API_IMAGE=/ { print "API_IMAGE=" img; done=1; next }
  { print }
  END { if (!done) print "API_IMAGE=" img }
' "$ENV_FILE" >"$tmp"
mv "$tmp" "$ENV_FILE"
chmod 600 "$ENV_FILE"

staging_ensure_network_key

printf 'Desplegando staging %s …\n' "$NEW_IMAGE"
if [[ "$NEW_IMAGE" == ghcr.io/* ]]; then
  docker compose pull staging-api
fi
docker compose up -d staging-api

printf 'Esperando healthy (hasta 120 s)…\n'
ok=0
for _ in $(seq 1 24); do
  cid="$(docker compose ps -q staging-api 2>/dev/null || true)"
  if [[ -n "$cid" ]]; then
    h="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$cid" 2>/dev/null || true)"
    [[ "$h" == "healthy" ]] && { ok=1; break; }
  fi
  sleep 5
done

if [[ "$ok" -ne 1 ]]; then
  printf 'La API de staging no quedó healthy. Últimos logs:\n' >&2
  docker compose logs --tail=80 staging-api >&2 || true
  exit 1
fi

printf 'OK: staging healthy con %s\n' "$NEW_IMAGE"
printf 'Producción (~/luxtimee) no se reinició.\n'
