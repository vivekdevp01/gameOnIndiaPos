# GameOn Backend - Phase 0: Backup, Restore, DR

## 0. Kaun si cheez kahan hai

- Asli data: MySQL (Railway volume) + file bucket (S3\_\* variables)
- Device: sirf offline cache/queue. Redis: backup nahi chahiye.
- **Sabse bada risk:** DB backup me `KEYCARD_*` aur `PAYMENT_ENCRYPTION_KEY` se encrypted data hai. Ye keys kho gayi to restore ke baad bhi wo data padha nahi jayega. Inhe password manager me rakho (neeche list).

## 1. Repo structure (ye backend repo ka root hai)

```
.github/workflows/ci.yml                    PR par type-check + safety
.github/workflows/db-restore-verify.yml     weekly restore test
.gitattributes                              .sh LF
.gitignore                                  .env aur backup-out ignore
ops/README_BACKUP.md
ops/backup/Dockerfile
ops/backup/backup.sh            DB backup -> R2
ops/backup/restore-verify.sh    restore proof
ops/backup/bucket-sync.sh       S3 bucket files -> R2
ops/backup/offsite-copy.sh      R2 -> doosra provider (B2 etc.)
src/ scripts/ ...               tumhara maujooda code (unchanged)
```

Existing app service ko koi change nahi: us repo me root par Dockerfile nahi hai, Railway app ko pehle jaise hi build karega.

## 2. Password manager me ye sab save karo (Railway variables ki list)

JWT*SECRET, JWT_EXPIRES_IN, CUSTOMER_JWT_SECRET, KEYCARD_AES_KEY, KEYCARD_KEY_A, KEYCARD_KEYB_MASTER, PAYMENT_ENCRYPTION_KEY, DB*_, REDIS*URL, R2*_, S3*\*, RESEND*_, TWILIO\__, WHATSAPP\_\*, SENTRY_DSN, APP_BASE_URL, API_PUBLIC_URL, BACKEND_BASE_URL, CORS_ORIGINS, DEFAULT_CUSTOMER_TENANT_SLUG, + BACKUP_PASSPHRASE.
Railway -> service -> Variables -> "Raw Editor" se poora text copy karke encrypted note me rakho (screenshot nahi).

## 3. Production flags check karo (abhi!)

`PAYMENT_MOCK_MODE` aur `OTP_DELIVERY_BYPASSED` production me `false` hone chahiye. Value dekhne ke liye aankh wale icon par click karo. `true` hai to payment/OTP asli nahi chal rahe.

## 4. Setup

1. MySQL version check (`SELECT VERSION();`) -> Dockerfile ka MYSQL_TAG (tumhara 8.4.13, to 8.4).
2. R2: bucket `gameon-db-backups` + NAYA token (app wale R2\_\* token ko reuse mat karo).
3. healthchecks.io: 4 checks (db 6h, files 1d, offsite 7d, verify 7d).
4. Railway service A "backup-db": repo = backend repo, variable `RAILWAY_DOCKERFILE_PATH=ops/backup/Dockerfile`, Cron `0 */6 * * *`, Watch Paths `/ops/**`, restart Never.
   Variables (app service se reference lo taaki DB wahi rahe):
   DB_HOST=${{gameOnIndiaPos.DB_HOST}}  DB_PORT=${{gameOnIndiaPos.DB_PORT}} DB_USER=${{gameOnIndiaPos.DB_USER}}  DB_PASSWORD=${{gameOnIndiaPos.DB_PASSWORD}} DB_NAME=${{gameOnIndiaPos.DB_NAME}}
   R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY (naye backup token wale), BACKUP_PASSPHRASE, HC_URL
   DB_HOST ki value dekho: `*.railway.internal` ho to best. Public proxy host ho to bhi chalega par internal better.
5. Service B "backup-files": same Dockerfile var, Start Command `/bin/bash /opt/backup/bucket-sync.sh`, Cron `0 2 * * *`.
   SRC*ENDPOINT=${{gameOnIndiaPos.S3_ENDPOINT}} SRC_BUCKET=${{gameOnIndiaPos.S3_BUCKET}} SRC_ACCESS_KEY_ID=${{gameOnIndiaPos.S3_ACCESS_KEY_ID}} SRC_SECRET_ACCESS_KEY=${{gameOnIndiaPos.S3_SECRET_ACCESS_KEY}} SRC_REGION=${{gameOnIndiaPos.S3_REGION}} + R2*\* (backup) + HC_URL_FILES
6. Service C "backup-offsite": Start Command `/bin/bash /opt/backup/offsite-copy.sh`, Cron `0 4 * * 0` (weekly). Backblaze B2 (ya koi S3-compatible) bucket + alag key: OFF*ENDPOINT OFF_BUCKET OFF_ACCESS_KEY_ID OFF_SECRET_ACCESS_KEY + R2*\* + HC_URL_OFFSITE.
7. Teeno "Run now" -> logs me DONE -> R2 aur B2 me files dikhein.
8. GitHub secrets: R2_ENDPOINT R2_BUCKET R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY BACKUP_PASSPHRASE DB_NAME HC_URL_VERIFY; variable RESTORE_DB_IMAGE. Actions -> DB restore verify -> Run -> PASS.
9. Uptime monitor `/health`; Railway disk alert 80%; sab accounts par 2FA.
   Migration wale deploy se pehle: backup-db "Run now".

## 5. Git workflow

main par branch protection (PR required, force-push band). Branch -> PR -> CI green -> (staging par test) -> merge -> deploy. Hotfix: main se hotfix/x branch.

## 6. Disaster cases

A. Railway crash: naya MySQL -> R2 se latest .sql.gz.enc -> `openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE -in X.sql.gz.enc -out X.sql.gz` -> `gunzip -c X.sql.gz | mysql -h H -u U -p DB` -> files `rclone copy` naye bucket me -> app GitHub se deploy + sab env variables (password manager se) -> DNS -> /health.
B. Hack: app band, sab secrets rotate (JWT/KEYCARD keys ko rotate karne se pehle socho: KEYCARD/PAYMENT keys badli to purana encrypted data nahi padhega, alag plan chahiye), clean time se pehle ka backup scratch DB me restore karke check, phir production.
C. R2 hack: backup encrypted; offsite copy (B2) alag credentials par.

## 7. RPO / RTO

RPO ~6h. RTO ~1-2h.

## 8. Test status

Local pass: backup, encrypted backup, verify, wrong passphrase, corrupt, tamper, stale, DB down, fail-alert, retention. Untested: R2/B2 upload, bucket-sync, offsite-copy, Docker build, ci.yml (tsc errors pehle se ho sakte hain).
