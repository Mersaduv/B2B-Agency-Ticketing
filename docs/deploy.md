# Production Deploy Guide (Windows Server)

Official production deployment steps for **B2B Agency Ticketing** on this server.

Related docs: [`PROJECT_GUIDE.md`](PROJECT_GUIDE.md) · [`PROJECT_GUIDE.en.md`](PROJECT_GUIDE.en.md)

---

## Temporary note (CSRF / HTTP 419)

CSRF verification is currently **disabled globally** in `bootstrap/app.php` to avoid `419` during Windows/port `8080` bring-up.
Re-enable `ValidateCsrfToken` before final production hardening.

---

## Server paths (this machine)

| Tool | Path |
|------|------|
| Project | `D:\prod\B2B-Ticket\B2B-Agency-Ticketing` |
| PHP | `D:\php82\php.exe` |
| Composer | `D:\php82\php.exe D:\php82\composer.phar` |
| MySQL client | `D:\mysql-8\bin\mysql.exe` |
| MySQL host/port | `127.0.0.1:3310` |
| MySQL user | `root` |
| Database name | `b2b_agency_ticketing` |
| SQL dump file | `D:\b2b_agency_ticketing (2).sql` |

**Rule:** always call PHP as `D:\php82\php.exe` (not bare `php`). Prefer **one-line** PowerShell commands separated with `;`.

---

## 0) Open PowerShell in project folder

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing
```

---

## 1) Pull / update code

### First time (clone)

```powershell
cd D:\prod\B2B-Ticket ; git clone <YOUR_REPO_URL> B2B-Agency-Ticketing ; cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; git checkout main
```

### Later updates (pull + rebuild + cache)

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" artisan down --retry=60 --secret="deploy-bypass" ; git fetch --all --tags ; git pull origin main ; & "D:\php82\php.exe" "D:\php82\composer.phar" install --no-dev --optimize-autoloader ; npm ci ; npm run build ; & "D:\php82\php.exe" artisan migrate --force ; & "D:\php82\php.exe" artisan config:cache ; & "D:\php82\php.exe" artisan route:cache ; & "D:\php82\php.exe" artisan view:cache ; & "D:\php82\php.exe" artisan event:cache ; & "D:\php82\php.exe" artisan queue:restart ; & "D:\php82\php.exe" artisan up
```

### Clear caches (when config/routes look stale)

```powershell
& "D:\php82\php.exe" artisan view:clear ; & "D:\php82\php.exe" artisan config:clear ; & "D:\php82\php.exe" artisan route:clear ; & "D:\php82\php.exe" artisan cache:clear
```

### Rebuild optimized caches after clear

```powershell
& "D:\php82\php.exe" artisan config:cache ; & "D:\php82\php.exe" artisan route:cache ; & "D:\php82\php.exe" artisan view:cache ; & "D:\php82\php.exe" artisan event:cache
```

---

## 2) Database import (from dump file)

Dump file on this server:

```text
D:\b2b_agency_ticketing (2).sql
```

### Create database if missing

```powershell
& "D:\mysql-8\bin\mysql.exe" -u root --password="Herat!@#$" --host=127.0.0.1 --port=3310 -e "CREATE DATABASE IF NOT EXISTS b2b_agency_ticketing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### Import dump into server database

```powershell
Get-Content -Path "D:\b2b_agency_ticketing (2).sql" -Raw -Encoding UTF8 | & "D:\mysql-8\bin\mysql.exe" -u root --password="Herat!@#$" --host=127.0.0.1 --port=3310 -D b2b_agency_ticketing
```

Alternative (cmd-style redirection also works in PowerShell with `cmd /c`):

```powershell
cmd /c "\"D:\mysql-8\bin\mysql.exe\" -u root --password=\"Herat!@#$\" --host=127.0.0.1 --port=3310 -D b2b_agency_ticketing < \"D:\b2b_agency_ticketing (2).sql\""
```

### After import — run any pending migrations

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" artisan migrate --force ; & "D:\php82\php.exe" artisan migrate:status
```

### Optional: export a fresh dump from this server later

```powershell
& "D:\mysql-8\bin\mysqldump.exe" -u root --password="Herat!@#$" --host=127.0.0.1 --port=3310 --single-transaction --routines --triggers --default-character-set=utf8mb4 b2b_agency_ticketing | Out-File -FilePath "D:\b2b_agency_ticketing_backup_$(Get-Date -Format yyyyMMdd).sql" -Encoding utf8
```

### Storage files (uploads / KYC / receipts)

SQL dump does **not** include uploaded files. Copy `storage\app\public` (and private uploads if used), then:

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" artisan storage:link
```

---

## 3) Production `.env` preparation

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; Copy-Item .env.example .env -Force ; & "D:\php82\php.exe" artisan key:generate
```

Set these values in `.env` for this server:

```env
APP_NAME="B2B Agency Ticketing"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://your-domain.example

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3310
DB_DATABASE=b2b_agency_ticketing
DB_USERNAME=root
DB_PASSWORD="Herat!@#$"

SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax

QUEUE_CONNECTION=database
CACHE_STORE=database
FILESYSTEM_DISK=local

LOG_CHANNEL=stack
LOG_LEVEL=error
```

### Production rules

| Setting | Required | Why |
|---------|----------|-----|
| `APP_ENV` | `production` | Production defaults |
| `APP_DEBUG` | `false` | Never expose stack traces |
| `DB_PORT` | `3310` | This server MySQL port |
| `SESSION_ENCRYPT` | `true` | Encrypt sessions |
| `QUEUE_CONNECTION` | `database` | Project queue design (`after_commit=true`) |

After editing `.env`:

```powershell
& "D:\php82\php.exe" artisan config:clear ; & "D:\php82\php.exe" artisan config:cache
```

---

## 4) Production app preparation (one-liner)

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" "D:\php82\composer.phar" install --no-dev --optimize-autoloader ; npm ci ; npm run build ; & "D:\php82\php.exe" artisan storage:link ; & "D:\php82\php.exe" artisan migrate --force ; & "D:\php82\php.exe" artisan config:cache ; & "D:\php82\php.exe" artisan route:cache ; & "D:\php82\php.exe" artisan view:cache ; & "D:\php82\php.exe" artisan event:cache
```

### Composer only

```powershell
& "D:\php82\php.exe" "D:\php82\composer.phar" install --no-dev --optimize-autoloader
```

### Frontend build only

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; npm ci ; npm run build
```

### Smoke checks

```powershell
& "D:\php82\php.exe" artisan about ; & "D:\php82\php.exe" artisan migrate:status ; & "D:\php82\php.exe" artisan queue:failed
```

Document root for IIS/Nginx/Apache must be:

```text
D:\prod\B2B-Ticket\B2B-Agency-Ticketing\public
```

Health endpoint: `GET /up`

---

## 5) Queue workers (required)

`QUEUE_CONNECTION=database` with `after_commit=true`.

Queues used by this project:

| Queue | Purpose |
|-------|---------|
| `notifications` | booking/top-up notifications |
| `pdf` | ticket PDF generation |
| `inventory` | expired holds / pending bookings |
| `ops` | trip generation / stale operation logs |
| `reports` | report jobs |
| `default` | fallback |

### Start worker (one-liner, keep this PowerShell window open)

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default --tries=3 --timeout=120 --sleep=1 --max-time=3600
```

### Restart workers after deploy

```powershell
& "D:\php82\php.exe" artisan queue:restart
```

### Failed jobs

```powershell
& "D:\php82\php.exe" artisan queue:failed ; & "D:\php82\php.exe" artisan queue:retry all
```

### Windows Task Scheduler / NSSM (recommended for always-on)

Create a scheduled task or NSSM service that runs:

```text
D:\php82\php.exe
```

Arguments:

```text
D:\prod\B2B-Ticket\B2B-Agency-Ticketing\artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default --tries=3 --timeout=120 --sleep=1 --max-time=3600
```

Start in:

```text
D:\prod\B2B-Ticket\B2B-Agency-Ticketing
```

Restart the service after every deploy (`queue:restart` or restart the Windows service).

Without a worker, jobs stay in the `jobs` table and notifications/PDFs will not run.

---

## 6) Scheduler (required)

Scheduled tasks:

| When | What |
|------|------|
| Every minute | `ReleaseExpiredHoldsJob` |
| Every minute | `ExpirePendingBookingsJob` |
| Every 5 minutes | `MarkStaleOperationLogsJob` |
| Daily 00:10 | `GenerateTripsJob(14)` |
| Daily 02:00 | `trips:cleanup-generated` |

These dispatch into the database queue — the **queue worker must also be running**.

### Production: Windows Task Scheduler (every minute)

Program/script:

```text
D:\php82\php.exe
```

Arguments:

```text
D:\prod\B2B-Ticket\B2B-Agency-Ticketing\artisan schedule:run
```

Start in:

```text
D:\prod\B2B-Ticket\B2B-Agency-Ticketing
```

Trigger: **repeat every 1 minute**, indefinitely.

### Manual / debug scheduler (keep window open)

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" artisan schedule:work
```

### List schedules

```powershell
& "D:\php82\php.exe" artisan schedule:list
```

---

## 7) Start commands (cheat sheet)

### Cold start (first production bring-up)

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" "D:\php82\composer.phar" install --no-dev --optimize-autoloader ; npm ci ; npm run build ; Copy-Item .env.example .env -Force
```

Then edit `.env` (DB port `3310`, `APP_ENV=production`, `APP_DEBUG=false`, DB password), then:

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" artisan key:generate ; Get-Content -Path "D:\b2b_agency_ticketing (2).sql" -Raw -Encoding UTF8 | & "D:\mysql-8\bin\mysql.exe" -u root --password="Herat!@#$" --host=127.0.0.1 --port=3310 -D b2b_agency_ticketing ; & "D:\php82\php.exe" artisan migrate --force ; & "D:\php82\php.exe" artisan storage:link ; & "D:\php82\php.exe" artisan config:cache ; & "D:\php82\php.exe" artisan route:cache ; & "D:\php82\php.exe" artisan view:cache
```

Start worker (separate window/service):

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default --tries=3 --timeout=120 --sleep=1
```

Ensure Task Scheduler runs every minute:

```text
D:\php82\php.exe D:\prod\B2B-Ticket\B2B-Agency-Ticketing\artisan schedule:run
```

### After Windows reboot

1. Start MySQL (`3310`)
2. Start IIS/Nginx/web site
3. Start queue worker service/task
4. Confirm schedule task is enabled

### Deploy update one-liner

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" artisan down ; git pull ; & "D:\php82\php.exe" "D:\php82\composer.phar" install --no-dev --optimize-autoloader ; npm ci ; npm run build ; & "D:\php82\php.exe" artisan migrate --force ; & "D:\php82\php.exe" artisan optimize ; & "D:\php82\php.exe" artisan queue:restart ; & "D:\php82\php.exe" artisan up
```

### Do not use as production web server

```powershell
# DEBUG ONLY — not for production traffic
& "D:\php82\php.exe" artisan serve --host=0.0.0.0 --port=8000
```

---

## 8) Post-deploy verification

1. `.env` has `APP_DEBUG=false` and `DB_PORT=3310`
2. Admin / Transport / Agency login works
3. Hold + book a seat; wallet debit is immediate
4. A job appears in `jobs` then is consumed by the worker (PDF/notification)
5. `schedule:list` shows expected schedules
6. `queue:failed` is empty or reviewed

```powershell
& "D:\php82\php.exe" artisan about ; & "D:\php82\php.exe" artisan schedule:list ; & "D:\php82\php.exe" artisan queue:failed
```

---

## 9) Rollback notes

```powershell
cd D:\prod\B2B-Ticket\B2B-Agency-Ticketing ; & "D:\php82\php.exe" artisan down ; git reset --hard <PREVIOUS_GOOD_SHA> ; & "D:\php82\php.exe" "D:\php82\composer.phar" install --no-dev --optimize-autoloader ; npm ci ; npm run build ; & "D:\php82\php.exe" artisan optimize ; & "D:\php82\php.exe" artisan queue:restart ; & "D:\php82\php.exe" artisan up
```

For database rollback: restore from a mysqldump taken **before** the bad deploy. Do not casually run `migrate:rollback` on a live wallet/booking database.

---

*Windows server paths aligned for this host — December 2026.*
