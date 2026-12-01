#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
python3 - "$ROOT/backup-staging.sh" <<'PY'
import fnmatch, pathlib, sys
text = pathlib.Path(sys.argv[1]).read_text()
needle = 'staging-luxtimee-${STAMP}.dump'
if needle not in text:
    sys.exit("falta el nombre staging-luxtimee")
if "/luxtimee-${STAMP}.dump" in text.replace("/staging-luxtimee-${STAMP}.dump", ""):
    sys.exit("nombre de dump de producción")
name = "staging-luxtimee-2026-12-01-0314.dump"
assert not fnmatch.fnmatch(name, "luxtimee-*.dump")
assert fnmatch.fnmatch("luxtimee-staging-2026-12-01-0314.dump", "luxtimee-*.dump")
print("OK backup-name")
PY
