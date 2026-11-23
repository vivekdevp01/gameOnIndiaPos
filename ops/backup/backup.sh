#!/usr/bin/env bash
# ops/backup/backup.sh  -  production database backup
#
# One consistent snapshot -> gzip -> (optional AES-256) -> Cloudflare R2,
# plus a manifest (exact row counts + sha256) so a restore can be CHECKED
# instead of trusted. Every failure path exits non-zero and pings the
# dead-man's-switch so you are told even if this job never runs at all.
#
# Required env (same names the app uses):  DB_HOST DB_PORT DB_USER DB_PASSWORD DB_NAME
# Upload env (not needed with SKIP_UPLOAD=1): R2_BUCKET R2_ACCESS_KEY_ID
#   R2_SECRET_ACCESS_KEY and R2_ENDPOINT (or R2_ACCOUNT_ID)
# Optional:
#   BACKUP_PASSPHRASE  encrypt the file (STRONGLY recommended)
#   HC_URL             healthchecks.io style ping URL (start / success / fail)
#   OUT_DIR            local staging dir (default ./backup-out)
#   KEEP_ALL_DAYS=3  KEEP_DAILY=30  KEEP_MONTHLY=12   retention (see should_keep)
#   PRUNE=1            set 0 if you use an R2 lifecycle rule instead
#   DUMP_TIMEOUT=1800  seconds before a hung dump is killed
#   BACKUP_PREFIX=daily  folder inside the bucket
set -Eeuo pipefail

: "${DB_HOST:?DB_HOST missing}" "${DB_USER:?DB_USER missing}" "${DB_PASSWORD:?DB_PASSWORD missing}" "${DB_NAME:?DB_NAME missing}"
DB_PORT="${DB_PORT:-3306}"
OUT_DIR="${OUT_DIR:-./backup-out}"
KEEP_ALL_DAYS="${KEEP_ALL_DAYS:-3}"
KEEP_DAILY="${KEEP_DAILY:-30}"
KEEP_MONTHLY="${KEEP_MONTHLY:-12}"
PRUNE="${PRUNE:-1}"
DUMP_TIMEOUT="${DUMP_TIMEOUT:-1800}"
BACKUP_PREFIX="${BACKUP_PREFIX:-daily}"
export MYSQL_PWD="$DB_PASSWORD"

ping_hc() {
  [ -n "${HC_URL:-}" ] || return 0
  if command -v curl >/dev/null 2>&1; then
    curl -fsS -m 10 --retry 3 -o /dev/null "${HC_URL}${1:-}" || true
  else
    python3 -c "import sys,urllib.request;urllib.request.urlopen(sys.argv[1],timeout=10)" "${HC_URL}${1:-}" >/dev/null 2>&1 || true
  fi
}
on_exit() {
  rc=$?
  if [ $rc -ne 0 ]; then echo "BACKUP FAILED (exit $rc)"; ping_hc "/fail"; fi
}
trap on_exit EXIT

# ---- retention policy, one pure function so it can be unit-tested --------
# keep everything newer than KEEP_ALL_DAYS; older: keep only the 00:00-UTC
# backup of each day up to KEEP_DAILY days; older: keep only the 1st of a
# month up to KEEP_MONTHLY months.
should_keep() {   # $1 = object key / file name ; $2 = "today" YYYYMMDD (override for tests)
  local key="$1" today="${2:-$(date -u +%Y%m%d)}" d hh
  d=$(echo "$key" | sed -nE 's#.*-([0-9]{8})-[0-9]{6}Z.*#\1#p')
  hh=$(echo "$key" | sed -nE 's#.*-[0-9]{8}-([0-9]{2})[0-9]{4}Z.*#\1#p')
  [[ "$d" =~ ^[0-9]{8}$ ]] || return 0            # unknown file: never delete
  local c_all c_daily c_month
  c_all=$(date -u -d "${today} -${KEEP_ALL_DAYS} days" +%Y%m%d)
  c_daily=$(date -u -d "${today} -${KEEP_DAILY} days" +%Y%m%d)
  c_month=$(date -u -d "${today} -${KEEP_MONTHLY} months" +%Y%m%d)
  [ "$d" -ge "$c_all" ] && return 0
  [ "$hh" = "00" ] && [ "$d" -ge "$c_daily" ] && return 0
  [ "$hh" = "00" ] && [ "${d:6:2}" = "01" ] && [ "$d" -ge "$c_month" ] && return 0
  return 1
}
if [ "${SOURCE_ONLY:-0}" = "1" ]; then trap - EXIT; return 0 2>/dev/null || exit 0; fi


# Never two backups at once (a slow run overlapping the next one).
if command -v flock >/dev/null 2>&1; then
  exec 9>"${LOCK_FILE:-/tmp/gameon-backup.lock}"
  flock -n 9 || { echo "another backup is already running - skipping"; trap - EXIT; exit 0; }
fi
ping_hc "/start"

DUMP_BIN="$(command -v mysqldump || command -v mariadb-dump || true)"
MYSQL_BIN="$(command -v mysql || command -v mariadb || true)"
[ -n "$DUMP_BIN" ] || { echo "FAIL: mysqldump not found"; exit 1; }
[ -n "$MYSQL_BIN" ] || { echo "FAIL: mysql client not found"; exit 1; }

mkdir -p "$OUT_DIR"
STAMP="$(date -u +%Y%m%d-%H%M%SZ)"
BASE="${DB_NAME}-${STAMP}"
SQL_GZ="$OUT_DIR/${BASE}.sql.gz"
FINAL="$SQL_GZ"
MANIFEST="$OUT_DIR/${BASE}.json"

supports() { "$DUMP_BIN" --help 2>/dev/null | grep -q -- "$1"; }
FLAGS=(--single-transaction --quick --routines --triggers --events --hex-blob
       --default-character-set=utf8mb4)
supports "--no-tablespaces"    && FLAGS+=(--no-tablespaces)
supports "--column-statistics" && FLAGS+=(--column-statistics=0)
supports "--set-gtid-purged"   && FLAGS+=(--set-gtid-purged=OFF)
CONN=(-h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER")

echo "[backup] dumping $DB_NAME from $DB_HOST:$DB_PORT ..."
timeout "$DUMP_TIMEOUT" "$DUMP_BIN" "${CONN[@]}" "${FLAGS[@]}" "$DB_NAME" | gzip -9 > "$SQL_GZ"

gzip -t "$SQL_GZ" || { echo "FAIL: gzip integrity"; exit 1; }
if ! gzip -dc "$SQL_GZ" | tail -n 5 | grep -q "Dump completed"; then
  echo "FAIL: dump has no 'Dump completed' trailer - it is incomplete"; exit 1
fi
SIZE=$(stat -c %s "$SQL_GZ")
[ "$SIZE" -gt 10000 ] || { echo "FAIL: dump is only $SIZE bytes"; exit 1; }

echo "[backup] counting rows ..."
SERVER_VERSION="$("$MYSQL_BIN" "${CONN[@]}" -N -e 'SELECT VERSION()')"
TABLES=$("$MYSQL_BIN" "${CONN[@]}" -N -e \
  "SELECT table_name FROM information_schema.tables WHERE table_schema='${DB_NAME}' AND table_type='BASE TABLE' ORDER BY table_name")
COUNTS=""
for t in $TABLES; do
  n=$("$MYSQL_BIN" "${CONN[@]}" -N -e "SELECT COUNT(*) FROM \`${DB_NAME}\`.\`${t}\`")
  COUNTS="${COUNTS}\"${t}\": ${n},"
done
COUNTS="${COUNTS%,}"

if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:BACKUP_PASSPHRASE -in "$SQL_GZ" -out "${SQL_GZ}.enc"
  rm -f "$SQL_GZ"; FINAL="${SQL_GZ}.enc"; ENCRYPTED=true
else
  ENCRYPTED=false
  echo "WARNING: BACKUP_PASSPHRASE not set - backup is NOT encrypted"
fi
SHA=$(sha256sum "$FINAL" | cut -d' ' -f1)
FINAL_NAME="$(basename "$FINAL")"

cat > "$MANIFEST" <<JSON
{
  "db": "${DB_NAME}",
  "createdAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "file": "${FINAL_NAME}",
  "bytes": $(stat -c %s "$FINAL"),
  "sha256": "${SHA}",
  "encrypted": ${ENCRYPTED},
  "serverVersion": "${SERVER_VERSION}",
  "tableCount": $(echo "$TABLES" | wc -w),
  "tables": { ${COUNTS} }
}
JSON
echo "[backup] wrote $FINAL_NAME ($(stat -c %s "$FINAL") bytes) + manifest"


if [ "${SKIP_UPLOAD:-0}" = "1" ]; then
  echo "[backup] SKIP_UPLOAD=1 - not uploading (local test)"; ping_hc ""; trap - EXIT; exit 0
fi

: "${R2_BUCKET:?R2_BUCKET missing}" "${R2_ACCESS_KEY_ID:?R2_ACCESS_KEY_ID missing}" "${R2_SECRET_ACCESS_KEY:?R2_SECRET_ACCESS_KEY missing}"
ENDPOINT="${R2_ENDPOINT:-https://${R2_ACCOUNT_ID:?R2_ACCOUNT_ID or R2_ENDPOINT missing}.r2.cloudflarestorage.com}"
export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" AWS_DEFAULT_REGION=auto
AWS=(aws --endpoint-url "$ENDPOINT")

echo "[backup] uploading to r2://$R2_BUCKET/$BACKUP_PREFIX/ ..."
"${AWS[@]}" s3 cp "$FINAL" "s3://$R2_BUCKET/$BACKUP_PREFIX/$FINAL_NAME" --no-progress
"${AWS[@]}" s3 cp "$MANIFEST" "s3://$R2_BUCKET/$BACKUP_PREFIX/$(basename "$MANIFEST")" --no-progress   # manifest LAST
REMOTE_SIZE=$("${AWS[@]}" s3api head-object --bucket "$R2_BUCKET" --key "$BACKUP_PREFIX/$FINAL_NAME" --query ContentLength --output text)
[ "$REMOTE_SIZE" = "$(stat -c %s "$FINAL")" ] || { echo "FAIL: uploaded size mismatch"; exit 1; }
MANIFEST_NAME="$(basename "$MANIFEST")"
rm -f "$FINAL" "$MANIFEST"

if [ "$PRUNE" = "1" ]; then
  echo "[backup] applying retention ..."
  mapfile -t KEYS < <("${AWS[@]}" s3api list-objects-v2 --bucket "$R2_BUCKET" --prefix "$BACKUP_PREFIX/${DB_NAME}-" \
      --query 'Contents[].Key' --output text | tr '\t' '\n' | grep -v '^None$' | sort)
  if [ "${#KEYS[@]}" -le 10 ]; then
    echo "  only ${#KEYS[@]} objects - not pruning"
  else
    for key in "${KEYS[@]}"; do
      [ "$key" = "$BACKUP_PREFIX/$FINAL_NAME" ] && continue
      [ "$key" = "$BACKUP_PREFIX/$MANIFEST_NAME" ] && continue
      should_keep "$key" || { echo "  deleting $key"; "${AWS[@]}" s3 rm "s3://$R2_BUCKET/$key" --only-show-errors; }
    done
  fi
fi
echo "[backup] DONE $BASE"
ping_hc ""
trap - EXIT