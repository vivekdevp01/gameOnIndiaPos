# GameOn Backend - Phase 0: Backup, Restore, Disaster Recovery

Last verified: 2026-11-24. Is file me koi secret nahi hai (sirf naam aur process). Secrets Bitwarden me hain.

## 0. Kaun si cheez kahan hai

- Asli data: MySQL (Railway volume `mysql-volume-y0l2`, 50 GB max) + file bucket (`S3_*` variables, Railway bucket).
- Device: sirf offline cache/queue. Redis: backup nahi chahiye.
- MySQL sirf private network par hai (`mysql.railway.internal`). Public Access kabhi enable mat karo.
- **Sabse bada risk:** DB me `KEYCARD_*` aur `PAYMENT_ENCRYPTION_KEY` se encrypted data hai. Ye keys kho gayi to restore ke baad bhi wo data padha nahi jayega. `BACKUP_PASSPHRASE` kho gayi to backup khulega hi nahi. Teeno Bitwarden me honi chahiye.

## 1. Data ki 3 copies

| Jagah                                                         | Kya                                                          | Kab                  |
| ------------------------------------------------------------- | ------------------------------------------------------------ | -------------------- |
| Railway (live)                                                | MySQL + bucket                                               | hamesha              |
| Cloudflare R2 `gameon-db-backups`                             | `daily/` (DB dump, encrypted) + `files/<bucket>/` (S3 files) | DB har 6h, files roz |
| Backblaze B2 `gameon-offsite-k4x9qz` (US West, `us-west-004`) | R2 ki poori copy, alag credentials                           | har Sunday           |

## 2. Repo structure (backend repo ka root)

```
.github/workflows/ci.yml                    PR par type-check + safety
.github/workflows/db-restore-verify.yml     weekly restore test (Sunday 03:00 IST)
.gitattributes                              .sh/Dockerfile/yml me LF
.gitignore
ops/README_BACKUP.md                        ye file
ops/backup/Dockerfile                       mysql:8.4 + awscli + rclone
ops/backup/install_rclone.py                rclone install (browser User-Agent, kyunki Python default UA ko 403 milta tha)
ops/backup/backup.sh                        DB backup -> R2
ops/backup/restore-verify.sh                restore proof
ops/backup/bucket-sync.sh                   S3 bucket files -> R2
ops/backup/offsite-copy.sh                  R2 -> Backblaze B2
src/ scripts/ ...                           app code (unchanged)
```

App service ko koi change nahi: repo ke root par Dockerfile nahi hai, Railway app ko pehle jaise hi build karta hai.

## 3. Railway services (3 backup services, sab me `RAILWAY_DOCKERFILE_PATH=ops/backup/Dockerfile`, Watch Paths `/ops/**`)

| Service          | Start Command                           | Cron (UTC)    | IST            | Healthchecks              |
| ---------------- | --------------------------------------- | ------------- | -------------- | ------------------------- |
| `backup-db`      | (default, Dockerfile CMD)               | `0 */6 * * *` | har 6 ghante   | `db-backup` 6h + 1h grace |
| `backup-files`   | `/bin/bash /opt/backup/bucket-sync.sh`  | `0 2 * * *`   | roz 7:30 AM    | `files-backup` 1d + 2h    |
| `backup-offsite` | `/bin/bash /opt/backup/offsite-copy.sh` | `0 4 * * 0`   | Sunday 9:30 AM | `offsite-copy` 7d + 1d    |

GitHub Action "DB restore verify" -> healthchecks `db-restore-verify` 7d + 1d.

Variables: `backup-db` me `DB_*` + `R2_*` + `BACKUP_PASSPHRASE` + `HC_URL`. `backup-files` me `SRC_*` (app ke `S3_*` ka reference) + `R2_*` (backup-db se reference) + `HC_URL_FILES`. `backup-offsite` me `R2_*` (reference) + `OFF_*` + `HC_URL_OFFSITE`.
Retention (R2 `daily/`): 3 din tak sab, 30 din tak roz ka 00:00 UTC wala, 12 mahine tak mahine ki 1 tarikh wala. 10 ya kam objects ho to prune nahi hota.

## 4. Bitwarden me kya hona chahiye

- `GameOn Production Secrets`: JWT_SECRET, CUSTOMER_JWT_SECRET, KEYCARD_AES_KEY, KEYCARD_KEY_A, KEYCARD_KEYB_MASTER, PAYMENT_ENCRYPTION_KEY, R2 keys, BACKUP_PASSPHRASE, healthchecks ping URLs.
- `Railway Variables Backup`: har service ka Variables -> Raw Editor ka text (screenshot nahi).
- `Backblaze B2 Offsite Backup`: bucket, endpoint, keyID, applicationKey, ping URLs.
- `2FA Recovery Codes`: GitHub, Cloudflare, Railway, Backblaze, healthchecks, Bitwarden, Gmail.

## 5. Production flags

`PAYMENT_MOCK_MODE` aur `OTP_DELIVERY_BYPASSED` production me `false` (checked 2026-11-23: dono false).

## 6. Migration rule

App `npm start` par `npm run migrate` chalata hai, to merge ke baad migration seedha production DB par chalti hai.
PR me migration hai ya nahi: `git diff --name-only origin/main...HEAD | grep -i migrat`.
Migration wale deploy se pehle:

1. Latest backup ko local MySQL me restore karke wahan `npm run migrate` chalao.
2. Production backup lo (`backup-db` -> Cron Runs me "Run now", nahi hai to cron ko temporarily `*/5 * * * *` karke run ke baad wapas `0 */6 * * *`).
3. R2 `daily/` me naya file ya healthchecks me abhi ka ping dekho, tab deploy karo.
   Migration me sirf jodna (nayi table/nullable column). Hatana/rename alag deploy me.

## 7. Git workflow

main par seedha push nahi: branch -> PR -> CI green -> merge. Hotfix: main se `hotfix/x` branch.
`.sh` files LF me hi rahengi (`.gitattributes`). Windows CRLF Linux par "bad interpreter ^M" deta hai.

## 8. Disaster cases

**A. Railway crash / DB delete / bad migration**

1. Naya MySQL 8.4 banao (Railway ya kahin bhi).
2. R2 `daily/` se latest `.sql.gz.enc` download karo.
3. `openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE -in X.sql.gz.enc -out X.sql.gz`
4. `gunzip -c X.sql.gz | mysql -h HOST -u USER -p DBNAME`
5. Files: `rclone copy` R2 `files/<bucket>/` -> naya bucket.
6. App GitHub se deploy + saari env variables (Bitwarden se) + naya `DB_*`.
7. DNS/domain, phir `/health`.
   **B. Hack:** app band, DB ko clean time se pehle ke backup se scratch DB me restore karke check, phir production. Saari keys rotate (JWT, R2, B2, API keys). `KEYCARD_*`/`PAYMENT_ENCRYPTION_KEY` rotate karne se pehle socho: badli to purana encrypted data nahi padhega, alag plan chahiye.
   **C. Cloudflare/R2 loss:** Backblaze me alag credentials par copy hai.
   **D. Records galat delete (staff):** backup ko scratch DB me restore karke sirf wo rows nikalo.
   Kabhi nahi: Railway me "Wipe Volume" / "Delete Volume", `mysql-volume-wQLC`, `indexed-parcel` bucket.

## 9. RPO / RTO

RPO ~6h (DB). RTO ~1-2h (abhi estimate; full restore drill ke baad measured number yahan likhna).

## 10. Test status (2026-11-24)

Pass (production par): `backup-db` run + R2 upload, encrypted dump ~3.2 MB, 83 tables ~46k rows. GitHub "DB restore verify" `VERIFY: PASS` (83/83 tables, rows 46427/46426). `backup-files` run OK. `backup-offsite` run OK (~48 MiB B2 me). Healthchecks email alert test OK. Railway volume alert (80/95/100%) on. Local-only tests: wrong passphrase, corrupt/tamper, stale, DB down, fail-alert, retention.
Baaki: full restore drill (nayi MySQL + backend + files), `backup-db` fail-alert (galat password se), staging environment aur `APP_ENV=staging` guard (staging me real SMS/WhatsApp/payment band), `package-lock.json` fix (alag PR), `mysql-volume-wQLC` aur `mysql-volume-PPuN` me kya hai check karna.
Mahine me ek baar ek encrypted backup offline (laptop/external drive) download karke rakhna.
