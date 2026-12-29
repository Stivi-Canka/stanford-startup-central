#!/usr/bin/env bash
# Run the database test suites against a DEV project. Each suite runs in one
# transaction that is rolled back, so it leaves nothing behind.
#
#   supabase/tests/run.sh <project ref> [suite ...]     default: every suite
#   PENDING="a.sql b.sql" supabase/tests/run.sh ...     apply unapplied
#                                                       migrations first, inside
#                                                       the same transaction
set -euo pipefail
LIVE_REF=mwwtxtutudpqququrbkd
ref=${1:?"usage: run.sh <dev project ref> [suite ...]"}
shift
if [ "$ref" = "$LIVE_REF" ]; then
  echo "These suites never run against the live project." >&2
  exit 2
fi
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
[ $# -gt 0 ] || set -- $(cd "$here" && for f in [a-z]*.sql; do echo "${f%.sql}"; done)

run() {
  {
    echo "begin;"
    for m in ${PENDING:-}; do cat "$m"; echo; done
    cat "$here/_setup.sql" "$here/$1.sql"
    echo "select json_build_object('passed', count(*) filter (where pass), 'failed', count(*) filter (where not pass), 'failures', coalesce(json_agg(name || '  [' || coalesce(got, '') || ']' order by n) filter (where not pass), '[]')) as report from pg_temp.results;"
    echo "rollback;"
  } > "$tmp/$1.sql"
  npx supabase@latest db query --remote="$ref" --yes -o json -f "$tmp/$1.sql" > "$tmp/$1.out" 2> "$tmp/$1.err" || true
  python3 - "$1" "$tmp/$1.out" "$tmp/$1.err" <<'PY'
import json, sys
name, out, err = sys.argv[1], open(sys.argv[2]).read(), open(sys.argv[3]).read()
try:
    report = json.loads(out[out.index("{"):])["rows"][0]["report"]
except (ValueError, KeyError, IndexError):
    print(f"ERROR {name}: {(out + err).strip()[-900:]}")
    sys.exit(1)
report = json.loads(report) if isinstance(report, str) else report
print(f"{'FAIL ' if report['failed'] or not report['passed'] else 'ok   '} {name}: {report['passed']} passed, {report['failed']} failed")
for failure in report["failures"]:
    print("   -", failure)
sys.exit(1 if report["failed"] or not report["passed"] else 0)
PY
}

pids=()
for suite in "$@"; do run "$suite" & pids+=($!); done
status=0
for pid in "${pids[@]}"; do wait "$pid" || status=1; done
exit $status
