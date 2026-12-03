# Production Deploy Guide

Official production deployment steps for **B2B Agency Ticketing** (Laravel 12 + Inertia/React).

Related docs: [`PROJECT_GUIDE.md`](PROJECT_GUIDE.md) · [`PROJECT_GUIDE.en.md`](PROJECT_GUIDE.en.md)

---

## 0) Server prerequisites

| Requirement | Notes |
|-------------|--------|
| PHP | **8.2+** with extensions: `mbstring`, `openssl`, `pdo_mysql`, `tokenizer`, `xml`, `ctype`, `json`, `bcmath`, `fileinfo`, `gd`/`imagick`, `curl` |
| Composer | 2.x |
| Node.js | 20+ (for `npm ci` / Vite build) |
| MySQL / MariaDB | InnoDB required (project uses real Foreign Keys) |
| Web server | Nginx or Apache pointing `public/` as document root |
| Process manager | **Supervisor** (or systemd) for queue workers + scheduler |

Recommended OS path example:

```text
/var/www/b2b-agency-ticketing
```

---

## 1) Pull / update code on the server

### First deploy (clone)

```bash
cd /var/www
git clone <YOUR_REPO_URL> b2b-agency-ticketing
cd b2b-agency-ticketing
git checkout main   # or your release branch
```

### Later updates (pull)

Always put the app in maintenance mode before updating:

```bash
cd /var/www/b2b-agency-ticketing

php artisan down --retry=60 --secret="deploy-bypass"

git fetch --all --tags
git pull origin main

composer install --no-dev --optimize-autoloader
npm ci
npm run build

php artisan migrate --force
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

php artisan up
```

If assets/config look stale after pull:

```bash
php artisan optimize:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

---

## 2) Database transfer

Production must use **MySQL/MariaDB InnoDB** (not SQLite).

### Option A — Export from source, import on server (recommended)

**On source (dev/staging):**

```bash
# Structure + data
mysqldump -u SOURCE_USER -p \
  --single-transaction \
  --routines \
  --triggers \
  --default-character-set=utf8mb4 \
  SOURCE_DATABASE > b2b_ticketing_$(date +%Y%m%d).sql
```

**Copy dump to server:**

```bash
scp b2b_ticketing_YYYYMMDD.sql user@SERVER:/tmp/
```

**On production server:**

```bash
mysql -u ROOT_OR_ADMIN -p -e "CREATE DATABASE IF NOT EXISTS b2b_ticketing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u ROOT_OR_ADMIN -p -e "CREATE USER IF NOT EXISTS 'b2b_app'@'localhost' IDENTIFIED BY 'STRONG_PASSWORD';"
mysql -u ROOT_OR_ADMIN -p -e "GRANT ALL PRIVILEGES ON b2b_ticketing.* TO 'b2b_app'@'localhost'; FLUSH PRIVILEGES;"

mysql -u b2b_app -p b2b_ticketing < /tmp/b2b_ticketing_YYYYMMDD.sql
```

### Option B — Fresh schema on server (empty production)

Use only when you intentionally start empty (no existing bookings/wallets):

```bash
cd /var/www/b2b-agency-ticketing
php artisan migrate --force
# Optional demo data — DO NOT run on a live customer DB
# php artisan db:seed --force
```

### After import checklist

1. Confirm engine is InnoDB for all tables.
2. Confirm Foreign Keys exist (project expects **86 FKs** when fully migrated).
3. Point `.env` `DB_*` to the production database.
4. Run pending migrations if the dump is older than current code:

```bash
php artisan migrate --force
php artisan migrate:status
```

### Storage files (uploads / KYC / receipts)

Database dump does **not** include uploaded files. Also copy:

```bash
# from source
rsync -avz storage/app/public/ user@SERVER:/var/www/b2b-agency-ticketing/storage/app/public/
rsync -avz storage/app/private/ user@SERVER:/var/www/b2b-agency-ticketing/storage/app/private/   # if used

# on server
php artisan storage:link
```

---

## 3) Production `.env` preparation

```bash
cd /var/www/b2b-agency-ticketing
cp .env.example .env
php artisan key:generate
```

Edit `.env` for production. Critical values:

```env
APP_NAME="B2B Agency Ticketing"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://your-domain.example

APP_LOCALE=en
APP_FALLBACK_LOCALE=en

LOG_CHANNEL=stack
LOG_LEVEL=error

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=b2b_ticketing
DB_USERNAME=b2b_app
DB_PASSWORD=STRONG_PASSWORD

SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax

QUEUE_CONNECTION=database
CACHE_STORE=database
FILESYSTEM_DISK=local

MAIL_MAILER=smtp
MAIL_HOST=smtp.your-provider.example
MAIL_PORT=587
MAIL_USERNAME=...
MAIL_PASSWORD=...
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS="noreply@your-domain.example"
MAIL_FROM_NAME="${APP_NAME}"
```

### Production rules (do not skip)

| Setting | Required value | Why |
|---------|----------------|-----|
| `APP_ENV` | `production` | Enables production defaults (incl. session encryption behavior) |
| `APP_DEBUG` | `false` | Never expose stack traces publicly |
| `APP_URL` | real HTTPS URL | Correct links, cookies, CSRF |
| `SESSION_ENCRYPT` | `true` | Encrypt session payloads |
| `SESSION_SECURE_COOKIE` | `true` | HTTPS-only cookies |
| `QUEUE_CONNECTION` | `database` | Matches project design (`after_commit=true`) |
| `DB_CONNECTION` | `mysql` | FK-safe production DB |

Generate/rotate app key only on first install (or when intentionally invalidating sessions):

```bash
php artisan key:generate
```

---

## 4) Production application preparation

Run once after `.env` + database are ready:

```bash
cd /var/www/b2b-agency-ticketing

composer install --no-dev --optimize-autoloader

npm ci
npm run build

php artisan storage:link
php artisan migrate --force

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

# Permissions (Linux example)
chown -R www-data:www-data storage bootstrap/cache
chmod -R ug+rwx storage bootstrap/cache
```

### Web server document root

Point Nginx/Apache to:

```text
/var/www/b2b-agency-ticketing/public
```

Health endpoint (Laravel):

```text
GET /up
```

### Quick smoke checks

```bash
php artisan about
php artisan migrate:status
php artisan route:list --path=admin
php artisan queue:failed
```

Open:

- `/admin`
- `/transport`
- `/agency` (or `/dashboard` after agency login)

---

## 5) Queue workers (required)

This project uses **`QUEUE_CONNECTION=database`** with **`after_commit=true`**.

Money/seat/booking core stays synchronous. Background queues handle:

| Queue | Typical jobs |
|-------|----------------|
| `notifications` | booking confirmed/cancelled notices, top-up notifications |
| `pdf` | ticket PDF cache/generation |
| `inventory` | release expired holds, expire pending bookings |
| `ops` | generate trips, mark stale operation logs |
| `reports` | report-related jobs (if any) |
| `default` | fallback |

Without a worker, jobs pile up in the `jobs` table and notifications/PDFs will not run.

### Recommended worker command (production)

```bash
php artisan queue:work database \
  --queue=notifications,pdf,inventory,ops,reports,default \
  --tries=3 \
  --timeout=120 \
  --sleep=1 \
  --max-jobs=500 \
  --max-time=3600
```

Notes:

- Order matters: higher-priority queues are listed first.
- `--tries=3` retries failed jobs before they move to `failed_jobs`.
- Restart workers after every deploy (code changes are not picked up by long-running workers).

### Supervisor config example

`/etc/supervisor/conf.d/b2b-queue.conf`:

```ini
[program:b2b-queue]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/b2b-agency-ticketing/artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default --tries=3 --timeout=120 --sleep=1 --max-time=3600
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
user=www-data
numprocs=2
redirect_stderr=true
stdout_logfile=/var/www/b2b-agency-ticketing/storage/logs/queue-worker.log
stopwaitsecs=3600
```

Apply:

```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start b2b-queue:*
sudo supervisorctl status
```

After each deploy:

```bash
php artisan queue:restart
# or
sudo supervisorctl restart b2b-queue:*
```

### Useful queue ops commands

```bash
# Watch failed jobs
php artisan queue:failed

# Retry all failed
php artisan queue:retry all

# Retry one
php artisan queue:retry <id>

# Flush failed table (destructive)
php artisan queue:flush

# One-shot processing (debug only)
php artisan queue:work database --once --queue=notifications,pdf,inventory,ops,reports,default
```

---

## 6) Scheduler (cron) — required

Scheduled tasks (from `bootstrap/app.php`):

| Schedule | Job / command |
|----------|----------------|
| Every minute | `ReleaseExpiredHoldsJob` |
| Every minute | `ExpirePendingBookingsJob` |
| Every 5 minutes | `MarkStaleOperationLogsJob` |
| Daily 00:10 | `GenerateTripsJob(14)` |
| Daily 02:00 | `trips:cleanup-generated` |

These jobs are dispatched to the **database queue**, so the **worker must also be running**.

### Crontab entry (production)

```bash
sudo crontab -u www-data -e
```

Add:

```cron
* * * * * cd /var/www/b2b-agency-ticketing && php artisan schedule:run >> /dev/null 2>&1
```

### Alternative: long-running scheduler (dev/staging only)

```bash
php artisan schedule:work
```

Prefer **cron + `schedule:run`** in production.

### Supervisor config for scheduler (optional alternative to cron)

```ini
[program:b2b-scheduler]
command=php /var/www/b2b-agency-ticketing/artisan schedule:work
autostart=true
autorestart=true
user=www-data
redirect_stderr=true
stdout_logfile=/var/www/b2b-agency-ticketing/storage/logs/scheduler.log
```

---

## 7) Start commands (cheat sheet)

### First start (cold server)

```bash
cd /var/www/b2b-agency-ticketing

# 1) deps + build
composer install --no-dev --optimize-autoloader
npm ci && npm run build

# 2) env + key (first time only)
cp .env.example .env
# edit .env for production
php artisan key:generate

# 3) DB
php artisan migrate --force
php artisan storage:link

# 4) caches
php artisan config:cache
php artisan route:cache
php artisan view:cache

# 5) permissions
chown -R www-data:www-data storage bootstrap/cache

# 6) start queue workers
sudo supervisorctl start b2b-queue:*

# 7) ensure cron exists for schedule:run
# * * * * * cd /var/www/b2b-agency-ticketing && php artisan schedule:run >> /dev/null 2>&1

# 8) reload web server
sudo systemctl reload nginx
```

### Start after reboot

```bash
sudo systemctl start nginx        # or apache2
sudo systemctl start mysql        # or mariadb
sudo supervisorctl start b2b-queue:*
# cron continues automatically if installed
```

### Manual foreground start (emergency / debug only)

```bash
# terminal 1 — queue worker
php artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default --tries=3

# terminal 2 — scheduler
php artisan schedule:work

# web traffic still served by Nginx/Apache → public/
```

Do **not** use `php artisan serve` as the production web server.

### Deploy update one-liner sequence

```bash
cd /var/www/b2b-agency-ticketing \
  && php artisan down \
  && git pull \
  && composer install --no-dev --optimize-autoloader \
  && npm ci && npm run build \
  && php artisan migrate --force \
  && php artisan optimize \
  && php artisan queue:restart \
  && php artisan up
```

---

## 8) Post-deploy verification

1. `APP_DEBUG=false` and HTTPS works.
2. Login works for Admin / Transport / Agency panels.
3. Create a test hold + booking; confirm wallet debit happens immediately.
4. Confirm a row appears in `jobs` then disappears while worker runs (PDF/notification).
5. `php artisan schedule:list` shows the expected schedules.
6. `storage/logs/laravel.log` has no repeated permission/queue errors.
7. `php artisan queue:failed` is empty (or reviewed).

---

## 9) Rollback notes

```bash
php artisan down
git reset --hard <PREVIOUS_GOOD_SHA>
composer install --no-dev --optimize-autoloader
npm ci && npm run build
php artisan migrate:status   # only roll forward if possible; avoid destructive DB rollback on live money data
php artisan optimize
php artisan queue:restart
php artisan up
```

For database rollback: restore from the latest mysqldump taken **before** the bad deploy. Do not casually run `migrate:rollback` on a live wallet/booking database.

---

*Aligned with project queue/schedule design as of December 2026.*
