#!/usr/bin/env bash
# ops/backup/offsite-copy.sh - 2nd copy of ALL backups (daily/ + files/) to a
# DIFFERENT provider (e.g. Backblaze B2, S3-compatible) with DIFFERENT credentials.
# Protects you if the Cloudflare account/token is hacked or lost (3-2-1 rule).
# `rclone copy` is additive: nothing is ever deleted on the destination.
# Env: R2_ENDPOINT R2_BUCKET R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY      (source = backup bucket)
#      OFF_ENDPOINT OFF_BUCKET OFF_ACCESS_KEY_ID OFF_SECRET_ACCESS_KEY (destination)
# Optional: OFF_REGION (default us-east-1), HC_URL_OFFSITE
set -Eeuo pipefail

ping_hc() {
  [ -n "${HC_URL_OFFSITE:-}" ] || return 0
  if command -v curl >/dev/null 2>&1; then
    curl -fsS -m 10 --retry 3 -o /dev/null "${HC_URL_OFFSITE}${1:-}" || true
  else
    python3 -c "import sys,urllib.request;urllib.request.urlopen(sys.argv[1],timeout=10)" "${HC_URL_OFFSITE}${1:-}" >/dev/null 2>&1 || true
  fi
}
on_exit() {
  rc=$?
  if [ $rc -ne 0 ]; then echo "OFFSITE COPY FAILED (exit $rc)"; ping_hc "/fail"; fi
}
trap on_exit EXIT

: "${R2_ENDPOINT:?R2_ENDPOINT missing}" "${R2_BUCKET:?R2_BUCKET missing}" "${R2_ACCESS_KEY_ID:?R2_ACCESS_KEY_ID missing}" "${R2_SECRET_ACCESS_KEY:?R2_SECRET_ACCESS_KEY missing}"
: "${OFF_ENDPOINT:?OFF_ENDPOINT missing}" "${OFF_BUCKET:?OFF_BUCKET missing}" "${OFF_ACCESS_KEY_ID:?OFF_ACCESS_KEY_ID missing}" "${OFF_SECRET_ACCESS_KEY:?OFF_SECRET_ACCESS_KEY missing}"
command -v rclone >/dev/null 2>&1 || { echo "FAIL: rclone not installed"; exit 1; }
ping_hc "/start"

# Source = backup R2 bucket (no_check_bucket: bucket-scoped keys may not check/create buckets)
export RCLONE_CONFIG_SRC_TYPE=s3 RCLONE_CONFIG_SRC_PROVIDER=Cloudflare \
  RCLONE_CONFIG_SRC_ENDPOINT="$R2_ENDPOINT" \
  RCLONE_CONFIG_SRC_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" RCLONE_CONFIG_SRC_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
  RCLONE_CONFIG_SRC_NO_CHECK_BUCKET=true
# Destination = 2nd provider (Backblaze B2 etc.)
export RCLONE_CONFIG_DST_TYPE=s3 RCLONE_CONFIG_DST_PROVIDER=Other \
  RCLONE_CONFIG_DST_ENDPOINT="$OFF_ENDPOINT" RCLONE_CONFIG_DST_REGION="${OFF_REGION:-us-east-1}" \
  RCLONE_CONFIG_DST_ACCESS_KEY_ID="$OFF_ACCESS_KEY_ID" RCLONE_CONFIG_DST_SECRET_ACCESS_KEY="$OFF_SECRET_ACCESS_KEY" \
  RCLONE_CONFIG_DST_NO_CHECK_BUCKET=true

echo "[offsite] copying r2://$R2_BUCKET -> $OFF_BUCKET ..."
rclone copy "SRC:${R2_BUCKET}" "DST:${OFF_BUCKET}" \
  --checksum --transfers 8 --retries 3 --low-level-retries 10 --stats-one-line -v
echo "[offsite] DONE"
ping_hc ""
trap - EXIT