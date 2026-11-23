#!/usr/bin/env bash
# ops/backup/bucket-sync.sh - copies the app's file bucket (uploads etc.)
# from the Railway Bucket (S3 compatible) to the backup R2 bucket.
# `rclone copy` is ADDITIVE: if a file is deleted by mistake in the source,
# the backup copy stays. Nothing is ever deleted in the backup.
# Needs env:
#   SRC_ENDPOINT SRC_BUCKET SRC_ACCESS_KEY_ID SRC_SECRET_ACCESS_KEY   (Railway bucket creds)
#   R2_ENDPOINT R2_BUCKET R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY       (backup bucket)
# Optional: SRC_REGION (default auto), HC_URL_FILES (healthchecks ping)
set -Eeuo pipefail

ping_hc() {
  [ -n "${HC_URL_FILES:-}" ] || return 0
  if command -v curl >/dev/null 2>&1; then
    curl -fsS -m 10 --retry 3 -o /dev/null "${HC_URL_FILES}${1:-}" || true
  else
    python3 -c "import sys,urllib.request;urllib.request.urlopen(sys.argv[1],timeout=10)" "${HC_URL_FILES}${1:-}" >/dev/null 2>&1 || true
  fi
}
on_exit() {
  rc=$?
  if [ $rc -ne 0 ]; then echo "FILES SYNC FAILED (exit $rc)"; ping_hc "/fail"; fi
}
trap on_exit EXIT

: "${SRC_ENDPOINT:?SRC_ENDPOINT missing}" "${SRC_BUCKET:?SRC_BUCKET missing}" "${SRC_ACCESS_KEY_ID:?SRC_ACCESS_KEY_ID missing}" "${SRC_SECRET_ACCESS_KEY:?SRC_SECRET_ACCESS_KEY missing}"
: "${R2_ENDPOINT:?R2_ENDPOINT missing}" "${R2_BUCKET:?R2_BUCKET missing}" "${R2_ACCESS_KEY_ID:?R2_ACCESS_KEY_ID missing}" "${R2_SECRET_ACCESS_KEY:?R2_SECRET_ACCESS_KEY missing}"
command -v rclone >/dev/null 2>&1 || { echo "FAIL: rclone not installed"; exit 1; }
ping_hc "/start"

# Source = Railway bucket. no_check_bucket: do not try to create/check the bucket
# (a bucket-scoped key is not allowed to, which otherwise causes AccessDenied).
export RCLONE_CONFIG_SRC_TYPE=s3 RCLONE_CONFIG_SRC_PROVIDER=Other \
  RCLONE_CONFIG_SRC_ENDPOINT="$SRC_ENDPOINT" RCLONE_CONFIG_SRC_REGION="${SRC_REGION:-auto}" \
  RCLONE_CONFIG_SRC_ACCESS_KEY_ID="$SRC_ACCESS_KEY_ID" RCLONE_CONFIG_SRC_SECRET_ACCESS_KEY="$SRC_SECRET_ACCESS_KEY" \
  RCLONE_CONFIG_SRC_NO_CHECK_BUCKET=true
# Destination = backup R2 bucket (Object Read & Write token needs no_check_bucket).
export RCLONE_CONFIG_DST_TYPE=s3 RCLONE_CONFIG_DST_PROVIDER=Cloudflare \
  RCLONE_CONFIG_DST_ENDPOINT="$R2_ENDPOINT" \
  RCLONE_CONFIG_DST_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" RCLONE_CONFIG_DST_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
  RCLONE_CONFIG_DST_NO_CHECK_BUCKET=true

echo "[files] copying $SRC_BUCKET -> r2://$R2_BUCKET/files/$SRC_BUCKET ..."
rclone copy "SRC:${SRC_BUCKET}" "DST:${R2_BUCKET}/files/${SRC_BUCKET}" \
  --checksum --transfers 8 --retries 3 --low-level-retries 10 --stats-one-line -v
echo "[files] DONE"
ping_hc ""
trap - EXIT