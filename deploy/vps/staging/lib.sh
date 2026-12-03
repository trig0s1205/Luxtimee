#!/usr/bin/env bash
# Funciones compartidas de staging. No las uses desde ~/luxtimee.
set -euo pipefail

staging_die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

staging_root() {
  printf '%s\n' "${HOME}/luxtimee-staging"
}

staging_require_dir() {
  local root
  root="$(staging_root)"
  [[ -d "$root" ]] || staging_die "Falta $root"
  [[ -f "${root}/.env" ]] || staging_die "Falta ${root}/.env"
  [[ -f "${root}/docker-compose.yml" ]] || staging_die "Falta ${root}/docker-compose.yml"
  case "$root" in
    */luxtimee-staging) ;;
    *) staging_die "Directorio de staging inesperado: $root" ;;
  esac
  if [[ "$root" == "${HOME}/luxtimee" ]]; then
    staging_die "Rechazado: eso es producción."
  fi
}

staging_env_get() {
  local key="$1" file
  file="$(staging_root)/.env"
  grep -E "^${key}=" "$file" | cut -d= -f2- | tr -d '\r' || true
}

# Imprime el nombre de la red Docker del Caddy o la API de producción.
staging_first_id() {
  local ids="$1"
  printf '%s\n' "${ids%%$'\n'*}"
}

staging_detect_network() {
  local cid="" name=""
  cid="$(staging_first_id "$(docker ps -aq --filter name=luxtimee-caddy-1)")"
  if [[ -z "$cid" ]]; then
    cid="$(staging_first_id "$(docker ps -aq --filter name=luxtimee-api-1)")"
  fi
  [[ -n "$cid" ]] || staging_die "No encontré luxtimee-caddy-1 ni luxtimee-api-1 para detectar la red."
  name="$(docker inspect -f '{{json .NetworkSettings.Networks}}' "$cid" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(iter(d)) if d else "")')"
  [[ -n "$name" ]] || staging_die "El contenedor de producción no tiene red."
  printf '%s\n' "$name"
}

staging_ensure_network_key() {
  local root net cur tmp
  root="$(staging_root)"
  net="$(staging_detect_network)"
  cur="$(staging_env_get LUXTIMEE_DOCKER_NETWORK)"
  if [[ "$cur" == "$net" ]]; then
    printf 'Red Docker: %s\n' "$net"
    return 0
  fi
  tmp="$(mktemp)"
  awk -v net="$net" '
    BEGIN { done=0 }
    /^LUXTIMEE_DOCKER_NETWORK=/ { print "LUXTIMEE_DOCKER_NETWORK=" net; done=1; next }
    { print }
    END { if (!done) print "LUXTIMEE_DOCKER_NETWORK=" net }
  ' "${root}/.env" >"$tmp"
  mv "$tmp" "${root}/.env"
  chmod 600 "${root}/.env"
  printf 'Red Docker escrita en .env de staging: %s\n' "$net"
}

staging_refuse_prod_compose() {
  local pwd_now
  pwd_now="$(pwd)"
  if [[ "$pwd_now" == "${HOME}/luxtimee" ]]; then
    staging_die "Estás en ~/luxtimee (producción). Sal de ahí."
  fi
}
