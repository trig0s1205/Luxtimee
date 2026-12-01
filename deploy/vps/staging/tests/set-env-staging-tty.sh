#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCRIPT="${ROOT}/set-env-staging.sh"
REAL_HOME="${HOME}"
command -v python3 >/dev/null
fail() { printf 'FAIL: %s\n' "$*" >&2; exit 1; }

NOTTY="$(mktemp -d)"
set +e
setsid bash "$SCRIPT" </dev/null >"${NOTTY}/out" 2>"${NOTTY}/err"
NOTTY_RC=$?
set -e
[[ "$NOTTY_RC" -ne 0 ]] || fail "sin /dev/tty el script no debe terminar bien"
grep -q '/dev/tty' "${NOTTY}/err" || fail "falta el error de /dev/tty"

FAKE="$(mktemp -d)"
mkdir -p "${FAKE}/luxtimee-staging"
cat >"${FAKE}/luxtimee-staging/.env.staging.example" <<'EOF'
APP_ENV=staging
NODE_ENV=production
USE_MOCKS=false
FRONTEND_URL=https://preview.example.test
STAFF_LOGIN_SLUG=staging-portal-test
CLOUDINARY_FOLDER=luxtimee/staging/watches
API_DOMAIN=staging-api.luxtimee.com
API_IMAGE=ghcr.io/trig0s1205/luxtimee-api:sha-abc
DATABASE_URL=postgresql://USER:PASSWORD@HOST:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://USER:PASSWORD@HOST:5432/postgres
JWT_SECRET=CAMBIAR
JWT_REFRESH_SECRET=CAMBIAR
CLIENT_IP_SECRET=CAMBIAR
CRON_SECRET=CAMBIAR
CLOUDINARY_CLOUD_NAME=cloud
CLOUDINARY_API_KEY=CAMBIAR
CLOUDINARY_API_SECRET=CAMBIAR
SEED_ADMIN_PASSWORD=
EOF

python3 - "$SCRIPT" "$FAKE" <<'PY'
import os, sys, pty, select, subprocess, fcntl, termios

script, home = sys.argv[1], sys.argv[2]
jwt = "0123456789abcdef0123456789abcdef0123456789abcdef"
answers = [
    "", "", "", "", "", "", "", "",
    "u", "postgresql://dbuser:secret@db.example.com:6543/postgres?pgbouncer=true",
    "u", "postgresql://dbuser:secret@db.example.com:5432/postgres",
    "p", jwt,
    "p", jwt,
    "p", jwt,
    "p", jwt,
    "",
    "ckey123",
    "csecret123",
    "clave-falsa",
]
master, slave = pty.openpty()
garbage_r, garbage_w = os.pipe()
os.write(garbage_w, b"GARBAGE_STDIN\n" * 20)
os.close(garbage_w)

def preexec():
    os.setsid()
    fcntl.ioctl(1, termios.TIOCSCTTY, 0)

env = os.environ.copy()
env["HOME"] = home
env["TERM"] = "xterm"
proc = subprocess.Popen(
    ["bash", script],
    stdin=garbage_r,
    stdout=slave,
    stderr=slave,
    preexec_fn=preexec,
    env=env,
    close_fds=True,
)
os.close(garbage_r)
os.close(slave)
out = bytearray()

def drain():
    while True:
        ready, _, _ = select.select([master], [], [], 0.2)
        if not ready:
            if proc.poll() is not None:
                return
            continue
        try:
            chunk = os.read(master, 4096)
        except OSError:
            return
        if not chunk:
            return
        out.extend(chunk)

import threading
thread = threading.Thread(target=drain, daemon=True)
thread.start()
blob = "".join(a + "\n" for a in answers).encode()
view = memoryview(blob)
while view:
    n = os.write(master, view)
    view = view[n:]
try:
    rc = proc.wait(timeout=20)
except subprocess.TimeoutExpired:
    proc.kill()
    proc.wait(timeout=5)
    thread.join(timeout=2)
    sys.stderr.buffer.write(out)
    sys.exit("timeout")
thread.join(timeout=2)
os.close(master)
if rc != 0:
    sys.stderr.buffer.write(out)
    sys.exit(rc)
PY

ENVF="${FAKE}/luxtimee-staging/.env"
[[ -f "$ENVF" ]] || fail "no se escribió .env"
[[ "$(stat -c %a "$ENVF")" == "600" ]] || fail "permisos"
[[ ! -e "${FAKE}/luxtimee/.env" ]] || fail "escribió un .env de producción"
[[ ! -e "${REAL_HOME}/luxtimee/.env" || -f "${REAL_HOME}/luxtimee/.env" ]]
getv() { grep -E "^$1=" "$ENVF" | cut -d= -f2-; }
[[ "$(getv APP_ENV)" == "staging" ]] || fail "APP_ENV"
[[ "$(getv API_DOMAIN)" == "staging-api.luxtimee.com" ]] || fail "API_DOMAIN"
[[ "$(getv CLOUDINARY_FOLDER)" == "luxtimee/staging/watches" ]] || fail "folder"
[[ "$(getv DATABASE_URL)" == "postgresql://dbuser:secret@db.example.com:6543/postgres?pgbouncer=true" ]] || fail "db"
[[ "$(getv SEED_ADMIN_PASSWORD)" == "clave-falsa" ]] || fail "seed"
rm -rf "$FAKE" "$NOTTY"
printf 'OK set-env-staging tty\n'
