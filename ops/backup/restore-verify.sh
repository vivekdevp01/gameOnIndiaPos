#!/usr/bin/env bash
# ops/backup/restore-verify.sh
#
# Proves a backup is REAL: downloads the newest backup (or uses a local
# one), restores it into a SCRATCH database, and compares it with the
# manifest (same tables, same row counts). Exit 0 = PASS, 1 = FAIL.
#
# It can NEVER touch production: the target database name must start with
# "restore_" or "staging_".
#
# Target (scratch) server:
#   RESTORE_HOST RESTORE_PORT RESTORE_USER RESTORE_PASSWORD RESTORE_DB
# Source (pick one):
#   R2_BUCKET R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY (+ R2_ENDPOINT / R2_ACCOUNT_ID)
#   or LOCAL_MANIFEST=/path/to/<db>-<stamp>.json  (the .sql.gz[.enc] next to it)
# Optional: BACKUP_PASSPHRASE (if the backup is encrypted), DB_NAME (which db's
#   backups to look for), TOLERANCE_PCT (default 1),
#   MAX_AGE_HOURS (default 8; 0 = skip) - FAIL if the newest backup is older,
#   which catches a backup job that silently stopped running,
#   HC_URL (healthchecks.io style ping), BACKUP_PREFIX (default daily)
set -Eeuo pipefail
ping_hc() {
  [ -n "${HC_URL:-}" ] || return 0
  if command -v curl >/dev/null 2>&1; then
    curl -fsS -m 10 --retry 3 -o /dev/null "${HC_URL}${1:-}" || true
  else
    python3 -c "import sys,urllib.request;urllib.request.urlopen(sys.argv[1],timeout=10)" "${HC_URL}${1:-}" >/dev/null 2>&1 || true
  fi
}
WORK=""
on_exit() {
  rc=$?
  [ -n "$WORK" ] && rm -rf "$WORK"
  if [ $rc -ne 0 ]; then echo "VERIFY FAILED (exit $rc)"; ping_hc "/fail"; fi
}
trap on_exit EXIT
ping_hc "/start"

: "${RESTORE_HOST:?}" "${RESTORE_USER:?}" "${RESTORE_PASSWORD:?}" "${RESTORE_DB:?}"
RESTORE_PORT="${RESTORE_PORT:-3306}"
case "$RESTORE_DB" in
  restore_*|staging_*) ;;
  *) echo "REFUSED: RESTORE_DB must start with restore_ or staging_ (got '$RESTORE_DB')"; exit 1;;
esac
export MYSQL_PWD="$RESTORE_PASSWORD"
MYSQL_BIN="$(command -v mysql || command -v mariadb)"
CONN=(-h "$RESTORE_HOST" -P "$RESTORE_PORT" -u "$RESTORE_USER")
TOL="${TOLERANCE_PCT:-1}"
WORK="$(mktemp -d)"

if [ -n "${LOCAL_MANIFEST:-}" ]; then
  MAN="$LOCAL_MANIFEST"; DIR="$(dirname "$MAN")"
else
  : "${R2_BUCKET:?}" "${R2_ACCESS_KEY_ID:?}" "${R2_SECRET_ACCESS_KEY:?}"
  ENDPOINT="${R2_ENDPOINT:-https://${R2_ACCOUNT_ID:?}.r2.cloudflarestorage.com}"
  export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" AWS_DEFAULT_REGION=auto
  AWS=(aws --endpoint-url "$ENDPOINT")
  PREFIX="${BACKUP_PREFIX:-daily}/${DB_NAME:-}"
  KEY=$("${AWS[@]}" s3api list-objects-v2 --bucket "$R2_BUCKET" --prefix "$PREFIX" \
        --query 'Contents[?ends_with(Key, `.json`)].Key' --output text | tr '\t' '\n' | sort | tail -n 1)
  [ -n "$KEY" ] && [ "$KEY" != "None" ] || { echo "FAIL: no backup manifest found in R2"; exit 1; }
  echo "[verify] newest backup: $KEY"
  "${AWS[@]}" s3 cp "s3://$R2_BUCKET/$KEY" "$WORK/m.json" --no-progress
  FILE=$(python3 -c "import json;print(json.load(open('$WORK/m.json'))['file'])")
  "${AWS[@]}" s3 cp "s3://$R2_BUCKET/${BACKUP_PREFIX:-daily}/$FILE" "$WORK/$FILE" --no-progress
  MAN="$WORK/m.json"; DIR="$WORK"
fi

read -r FILE SHA ENC SRC_TABLES < <(python3 - "$MAN" <<'PY'
import json,sys
m=json.load(open(sys.argv[1]))
print(m["file"], m["sha256"], str(m["encrypted"]).lower(), m["tableCount"])
PY
)
BK="$DIR/$FILE"
MAX_AGE="${MAX_AGE_HOURS:-8}"
if [ "$MAX_AGE" != "0" ]; then
  AGE_H=$(python3 - "$MAN" <<'PY2'
import json,sys,datetime
m=json.load(open(sys.argv[1]))
t=datetime.datetime.strptime(m["createdAt"],"%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc)
print(int((datetime.datetime.now(datetime.timezone.utc)-t).total_seconds()//3600))
PY2
)
  echo "[verify] newest backup is ${AGE_H}h old (limit ${MAX_AGE}h)"
  [ "$AGE_H" -le "$MAX_AGE" ] || { echo "FAIL: newest backup is too old - the backup job has stopped working"; exit 1; }
fi
[ -f "$BK" ] || { echo "FAIL: backup file $BK missing"; exit 1; }

echo "[verify] checking checksum ..."
[ "$(sha256sum "$BK" | cut -d' ' -f1)" = "$SHA" ] || { echo "FAIL: checksum mismatch - file is corrupt"; exit 1; }

SQL="$WORK/dump.sql.gz"
if [ "$ENC" = "true" ]; then
  : "${BACKUP_PASSPHRASE:?backup is encrypted - BACKUP_PASSPHRASE missing}"
  openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE -in "$BK" -out "$SQL"
else
  cp "$BK" "$SQL"
fi
gzip -t "$SQL" || { echo "FAIL: gzip is corrupt"; exit 1; }

echo "[verify] restoring into scratch database $RESTORE_DB ..."
"$MYSQL_BIN" "${CONN[@]}" -e "DROP DATABASE IF EXISTS \`$RESTORE_DB\`; CREATE DATABASE \`$RESTORE_DB\` CHARACTER SET utf8mb4;"
gzip -dc "$SQL" | "$MYSQL_BIN" "${CONN[@]}" "$RESTORE_DB"

echo "[verify] comparing with the manifest ..."
python3 - "$MAN" "$TOL" "$RESTORE_DB" "${CONN[@]}" <<'PY' || { echo "VERIFY: FAIL"; exit 1; }
import json,sys,subprocess,os
man=json.load(open(sys.argv[1])); tol=float(sys.argv[2]); db=sys.argv[3]; conn=sys.argv[4:]
exe=subprocess.run("command -v mysql || command -v mariadb",shell=True,capture_output=True,text=True).stdout.strip()
def q(sql):
    r=subprocess.run([exe]+conn+["-N","-e",sql],capture_output=True,text=True)
    if r.returncode: raise SystemExit("query failed: "+r.stderr)
    return [l for l in r.stdout.splitlines() if l]
got=q(f"SELECT table_name FROM information_schema.tables WHERE table_schema='{db}' AND table_type='BASE TABLE'")
want=set(man["tables"].keys()); have=set(got)
bad=[]
if want-have: bad.append(f"missing tables: {sorted(want-have)}")
if have-want: bad.append(f"extra tables: {sorted(have-want)}")
total_src=total_got=0
for t,n in man["tables"].items():
    if t not in have: continue
    c=int(q(f"SELECT COUNT(*) FROM `{db}`.`{t}`")[0])
    total_src+=n; total_got+=c
    allowed=max(50, n*tol/100)
    if abs(c-n)>allowed: bad.append(f"{t}: manifest {n}, restored {c}")
    if n>0 and c==0: bad.append(f"{t}: EMPTY after restore (had {n})")
print(f"  tables: {len(have)}/{len(want)}   rows (manifest/restored): {total_src}/{total_got}")
if bad:
    print("  PROBLEMS:"); [print("   -",b) for b in bad]; sys.exit(1)
PY
echo "VERIFY: PASS  ($FILE restored and matches its manifest)"
ping_hc ""
rm -rf "$WORK"; trap - EXIT