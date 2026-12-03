# ممیزی عمیق پروژه — B2B Agency Ticketing

> تاریخ تست زنده: **۳ دسامبر ۲۰۲۶**  
> منبع: کدبیس + اتصال تعاملی MySQL (`db_ping=ok`) + `route:list` + شمارش صفحات/Jobها  
> Canvas تعاملی: `project-deep-audit.canvas.tsx`

---

## ۱) حکم یک‌خطی

پلتفرم B2B فروش بلیت اتوبوس با **سه پنل** (Admin / Transport / Agency) روی **Laravel 12 + Inertia/React** است؛ جریان فروش end-to-end روی داده واقعی کار می‌کند. دیتابیس به **InnoDB + ۸۶ FK واقعی** مهاجرت شده (فاز ۱–۴، دسامبر ۲۰۲۶).

---

## ۲) پشته تکنولوژی (Stack)

| لایه | تکنولوژی | نسخه/نکته |
|------|-----------|-----------|
| Backend | PHP + Laravel | PHP ^8.2 · Laravel ^12 |
| UI bridge | Inertia Laravel | ^2 |
| Frontend | React + Vite + Tailwind | React 18 · Vite 7 |
| PDF | mPDF | بلیت |
| Excel | PhpSpreadsheet | گزارش/مانیفست |
| Auth | Session (`web`) + Breeze | Sanctum نصب ولی بدون API توکن عملیاتی |
| Queue broker | **Laravel `database` queue** | `after_commit=true` |
| Session/Cache | database driver | جداول `sessions` / `cache` |
| DB | MySQL | **۴۷ جدول · همه InnoDB · ۸۶ Foreign Key** (RESTRICT/SET NULL/CASCADE کنترل‌شده) |

### مثال انسانی
مثل یک «باجه فروش بلیت» که سه اتاق دارد: اتاق نظارت (Admin)، اتاق شرکت حمل (Transport)، اتاق آژانس فروش (Agency). همه از یک دفتر مرکزی (Laravel) و یک انبار داده (MySQL) استفاده می‌کنند.

---

## ۳) معماری کلی

```mermaid
flowchart TB
  subgraph Clients
    A[Admin Browser RTL]
    G[Agency Browser RTL]
    T[Transport Browser RTL]
  end

  subgraph App[Laravel 12 + Inertia]
    MW[Middleware: auth · role · verification · CSRF · SecurityHeaders]
    CTRL[Controllers 66]
    SVC[Services 15]
    JOB[Jobs 9 · database queue]
  end

  subgraph Data[MySQL InnoDB + FK]
    DB[(47 tables · 86 FK)]
    Q[(jobs / failed_jobs)]
  end

  A --> MW
  G --> MW
  T --> MW
  MW --> CTRL
  CTRL --> SVC
  SVC --> DB
  SVC -->|after commit| JOB
  JOB --> Q
  JOB --> SVC
```

> برای معرفی کامل انسانی+تخصصی با نمودارهای لایه‌ای: [`docs/PROJECT_GUIDE.md`](PROJECT_GUIDE.md)

### مرز مسئولیت پنل‌ها

| پنل | Prefix | نقش‌ها | مالک داده |
|-----|--------|--------|-----------|
| Admin | `/admin` | `admin`, `super_admin` | KYC، topup، شهرها، نظارت، نقش‌ها، impersonation، تسویه/تطبیق |
| Transport | `/transport` | `transport_admin`, `transport_manager` | ناوگان، مسیر، ترمینال، سفر، seat-map، مانیفست، کارکنان شرکت |
| Agency | `/agency` + `/dashboard` | `agency_manager`, `agency_agent`, `agency_counter` | جستجو/صدور بلیت، wallet، کارکنان، KYC |

**قاعده معماری:** Admin نباید CRUD ناوگان/مسیر/ترمینال بسازد — دامنه Transport است.

---

## ۴) جریان کسب‌وکار (با مثال)

### Happy Path
1. Transport ثبت‌نام → مدارک → Admin تأیید  
2. Transport: Vehicle/Driver/Route/Terminal/Schedule/Trip  
3. Agency ثبت‌نام → KYC → Admin تأیید  
4. Agency: درخواست کریدیت → Admin تأیید → `WalletService::credit` با `reference=topup_credit:{id}`  
5. Agency: جستجو سفر → hold صندلی → `storeBatch` → confirm → `booking_debit:{id}`  
6. Transport: مانیفست / لغو سفر  
7. Admin: Settlement / Reconciliation / System Reports  

### مثال عددی از DB زنده
- `bookings=326` (confirmed 31 · cancelled 3 · completed 292)  
- `wallet_transactions`: credit 15 · debit 326  
- تست یکپارچگی: orphan booking/trip/wallet/seat = **۰** · confirmed بدون wallet_tx = **۰** · completed با reference تهی = **۰**

---

## ۵) فرانت‌اند — صفحات و فرم‌ها

**تعداد صفحات Inertia:** ۱۵۰− (شمارش فایل: **۱۴۸** `.jsx` در `resources/js/Pages`)

### ۵.۱ Admin (~۴۰ صفحه)
Dashboard، Agencies، TransportCompanies (+verification)، Users، Roles، AuditLogs، **SystemReports**، Impersonation، Wallet Topups/Transactions، ApprovalWorkflows، Trips/Analytics، Cities، Bookings، Manifests، Finance Settlements/Reconciliation، Reports، Support.

**فرم‌های کلیدی:** تأیید/رد آژانس و KYC، CRUD کاربر/نقش، تأیید topup، پرداخت تسویه، adjust/rebuild تطبیق، تیکت پشتیبانی.

### ۵.۲ Transport (~۶۵+ صفحه)
Register/Verification، Fleet Vehicles/Drivers/Maintenance، Routes، Terminals، Trips (Create/Edit/Show/Upcoming/Cancelled/SeatMap/Manifest/Status/Cancel)، Schedules، Inventory، Pricing، Bookings، Finance، CRM، Reports، Planning، Staff، Support، Settings stubs.

**فرم‌های کلیدی:** Trip wizard چندمرحله‌ای، لغو سفر با autocomplete تاریخ، HoldRules، Commission، Staff.

### ۵.۳ Agency (~۲۵ صفحه)
Dashboard، Bookings Create/Index/Show/Holds، Wallet/Topup/Transactions، Staff، Users، KYC، Reports، Support، Register.

**فرم‌های کلیدی:**
- **Create Booking wizard** (~۳۷۰۰ خط): search → seats → passengers → submit با `csrfFetch` + `idempotency_key`
- Topup + آپلود voucher
- KYC multi-image

### ۵.۴ Auth / Public
Login، Forgot/Reset Password، Profile، Public `/` و `/bus/{slug}`، API شهر/استان، ثبت‌نام Agency/Transport.

### الگوی UI
Layouts جدا (`AdminLayout` / `AgencyLayout` / `TransportLayout`)، RTL، Jalali date، `csrf.js` / axios XSRF.

---

## ۶) بک‌اند — کنترلرها، سرویس‌ها، Jobs

### ۶.۱ کنترلرها
**۶۶** فایل کنترلر. گروه‌های اصلی: `Admin\*`, `Agency\*`, `Transport\*`, `Auth\*`, `Api\ImageUploadController`, Registration controllers.

### ۶.۲ سرویس‌های عملیاتی (۱۵)

| سرویس | نقش | Sync/Queue |
|--------|-----|------------|
| WalletService | credit/debit/reverse + reference یکتا | **Sync + DB tx** |
| TopupService | درخواست/تأیید/رد شارژ | Sync مالی · notify صف |
| BookingService | confirm/cancel | Sync مالی · notify/PDF صف |
| SeatInventoryService | hold/claim/release/expire | Sync (Job فقط برای expire دوره‌ای) |
| SettlementService | close/approve/markPaid | Sync |
| ReconciliationService | rebuild/adjust/writeOff | Sync |
| ScheduleService | تولید سفر از برنامه | از Job روزانه |
| TicketPdfService | ساخت PDF | از Job `pdf` |
| NotificationService | ایمیل | از Job `notifications` |
| OperationLogger | گزارش سیستم | sync write · stale از Job |
| AdvancedBookingService | مسیر legacy | — |
| Security/Fraud | اعتبارسنجی درخواست | middleware/service |
| ManifestFormatter / LicenseNumberGenerator | کمکی | — |

### ۶.۳ Message Queue / Broker

**Broker پیش‌فرض Laravel:** `QUEUE_CONNECTION=database`  
**پس از commit:** `after_commit=true`

| Job | صف | محرک |
|-----|-----|------|
| ProcessBookingConfirmedJob | `notifications` | بعد از confirm |
| CacheTicketPdfJob | `pdf` | از confirm job |
| ProcessBookingCancelledJob | `notifications` | بعد از cancel |
| SendTopupNotificationJob | `notifications` | create/approve/reject/processed |
| ReleaseExpiredHoldsJob | `inventory` | هر دقیقه |
| ExpirePendingBookingsJob | `inventory` | هر دقیقه |
| MarkStaleOperationLogsJob | `ops` | هر ۵ دقیقه |
| GenerateTripsJob | `ops` | روزانه 00:10 |
| GenerateTicketPdf | `pdf` | سازگاری قدیمی → CacheTicketPdfJob |

```bash
php artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default
php artisan schedule:work
```

**آنچه نباید صف شود:** Wallet debit/credit، confirm/cancel مالی، claim صندلی، settlement/recon پولی.

---

## ۷) دیتابیس — جداول، روابط، تست زنده

### ۷.۱ خلاصه زنده
| متریک | مقدار |
|--------|--------|
| جداول | ۴۷ |
| Engine | **همه InnoDB** |
| FK در information_schema | **۸۶** (SET NULL ۴۵ · RESTRICT ۲۹ · CASCADE ۱۲) |
| Orphan روی همه FKها | **۰** |
| users / agencies / companies | ۱۳ / ۹ / ۲ |
| trips / trip_seats / bookings | ۴۴۸ / ۱۶۳۰۳ / ۳۲۶ |
| wallet_transactions / topups / settlements | ۳۴۱ / ۱۶ / ۳ |
| audit_logs / operation_logs / jobs | ۱۰۷۶ / ۰ / ۰ |

### ۷.۲ گروه‌بندی دامنه

**Auth/RBAC:** users, roles, permissions, role_permissions, user_roles, sessions, password_reset_tokens  
**Geo:** provinces, cities  
**Transport master:** companies, routes, terminals, stops, vehicles, vehicle_types, drivers, maintenances, trip_schedules  
**Inventory/ops:** trips, trip_seats, seats, booking_holds, scan_logs, manifests  
**Sales:** bookings, booking_passengers, booking_events  
**Wallet:** wallet_transactions, topup_requests, wallet_limits, wallet_approval_workflows, wallet_security_logs, wallet_fraud_detection_rules  
**Finance:** settlement_runs, reconciliation_cases, reconciliation_events  
**Ops/System:** operation_logs, audit_logs, support_tickets*, jobs, failed_jobs, job_batches, cache*

### ۷.۳ ER منطقی (Eloquent) — فروش

```mermaid
erDiagram
  AGENCIES ||--o{ USERS : has
  AGENCIES ||--o{ BOOKINGS : sells
  AGENCIES ||--o{ WALLET_TRANSACTIONS : ledger
  AGENCIES ||--o{ TOPUP_REQUESTS : requests
  COMPANIES ||--o{ TRIPS : operates
  COMPANIES ||--o{ ROUTES : owns
  TRIPS ||--o{ TRIP_SEATS : inventory
  TRIPS ||--o{ BOOKINGS : sold_on
  BOOKINGS }o--|| TRIP_SEATS : occupies
  BOOKINGS }o--o| WALLET_TRANSACTIONS : paid_by
  BOOKINGS }o--o| SETTLEMENT_RUNS : settled_in
```

### ۷.۴ روابط کلیدی (کاربردی)

| از | به | نوع | مثال |
|----|----|-----|------|
| Agency | Booking / WalletTx / Topup / User | 1:N | آژانس #1 چند بلیت |
| Company | Trip / Route / Vehicle / Driver | 1:N | شرکت حمل |
| Trip | TripSeat | 1:N | هر سفر هزاران صندلی |
| Booking | TripSeat | N:1 / claim | صندلی‌های رزروشده |
| Booking | WalletTransaction | N:1 | `wallet_transaction_id` |
| User | Role | M:N | `user_roles` |
| Role | Permission | M:N | `role_permissions` (روی route enforce نشده) |

### ۷.۵ قیود یکپارچگی مالی در اپ
- Unique `(agency_id, reference)` روی `wallet_transactions`  
- `idempotency_key` روی bookings (nullable unique)  
- Pricing سروری؛ discount/tax کلاینت prohibited  
- confirm/cancel فقط با `agency_id` مالک  

### ۷.۶ تست تعاملی انجام‌شده
اسکریپت `storage/app/_audit_probe.php`:
- `SELECT 1` → ok  
- شمارش جداول حیاتی  
- orphan checks → همه ۰  
- confirmed wallet بدون tx → ۰  

---

## ۸) کانال‌های ورودی

| کانال | مسیر | کنترل |
|-------|------|--------|
| Admin panel | `/admin/*` | auth + role admin |
| Transport panel | `/transport/*` | auth + role + verification |
| Agency panel | `/agency/*`, `/dashboard` | auth + role + KYC lock |
| Public register | `/agency/register`, `/transport/register` | guest + throttle 5/60 |
| Auth | `/login` … | guest + throttle |
| Upload API (web) | `/api/upload-image`, `/api/delete-image` | auth + CSRF + throttle 30/1 |
| Public browse | `/`, `/bus/{slug}`, `/api/cities` | باز |
| Impersonation | `/admin/impersonation` | فقط admin → فقط کاربر آژانس |

---

## ۹) معماری امنیت — چه چیزی برقرار است؟

### برقرار / خوب
- Session auth + password `hashed` cast  
- CSRF فعال روی وب (login و upload دیگر except نیستند)  
- Security headers: XFO, nosniff, Referrer-Policy, HSTS در production  
- Login throttle + register throttle  
- Wallet: lockForUpdate + reference idempotent + unique index  
- Booking: agency scope روی show/confirm/cancel؛ قیمت سروری  
- Queue after_commit برای side-effectها  
- آپلود: mime/size + prefix محدود برای delete  
- Impersonation محدود به agency users  

### ریسک‌های مهم باقی‌مانده

| شدت | موضوع | توضیح انسانی |
|-----|--------|--------------|
| High | افشای `hold_token` در seat map | آژانس دیگر ممکن است توکن hold را ببیند |
| High | حذف فایل بدون مالکیت | هر کاربر لاگین‌شده روی prefixهای مجاز |
| High | `permission` middleware بی‌استفاده | RBAC ریزدانه روی route نیست |
| Medium | `super_admin` bypass همه پنل‌ها | قدرت بیش از حد |
| Medium | ذخیره KYC/voucher روی disk عمومی | حدس URL |
| Medium | `APP_DEBUG=true` در local | در prod باید false |
| Low | بدون CSP سخت | XSS دفاع مرورگر کمتر |

```mermaid
flowchart LR
  REQ[HTTP Request] --> CSRF
  CSRF --> AUTH[auth session]
  AUTH --> ROLE[role middleware]
  ROLE --> VER[agency/transport verification]
  VER --> CTRL[Controller validation]
  CTRL --> SVC[Service + DB transaction]
  SVC --> Q[Queue after_commit]
```

---

## ۱۰) نقشه فرم‌های حساس (نمونه فیلد)

### Agency Booking Batch
- ورودی: `trip_id`, `selected_seats[]`, passenger fields, `idempotency_key` (required), `payment_method=wallet`  
- ممنوع: `discount_amount`, `tax_amount`, cash/card  
- سرور: قیمت از seat/trip، seat باید مال همان trip باشد  

### Topup Create
- مبلغ، روش پرداخت، تصویر voucher، اولویت  
- بعد از create: Job اعلان  

### Topup Approve (Admin)
- lock topup → credit با `topup_credit:{id}` → Job اعلان  

### Trip Cancel (Transport)
- trip + dates (+ recurring exceptions) → لغو بلیت‌های فعال از طریق BookingService  

---

## ۱۱) توصیه‌های معماری بعدی (اولویت)

1. ~~مهاجرت InnoDB + FK~~ **انجام شد** (فاز ۱–۴؛ polymorphic/varchar مثل `entity_id` و `parent_transaction_id` عمداً بدون FK)  
2. پنهان‌سازی `hold_token` از seat map عمومی/بین‌آژانسی  
3. ownership روی upload/delete  
4. وصل کردن `permission` middleware به routeهای مالی  
5. روشن نگه داشتن `queue:work` + `schedule:work` در محیط واقعی  
6. CSP و `SESSION_ENCRYPT` در production  

---

## ۱۲) ارجاعات فایل کلیدی

- معماری پنل: `.cursor/rules/project-architecture.mdc`  
- صف/عملیات: `docs/SYSTEM_OPERATION_REPORT.md`  
- روت‌ها: `routes/web.php`, `routes/auth.php`  
- صف: `config/queue.php`, `bootstrap/app.php`, `app/Jobs/*`  
- مالی: `app/Services/WalletService.php`, `BookingService.php`, `TopupService.php`  
- گزارش سیستم: `/admin/system-reports`  

---

*این سند با تست زنده DB در ۳ دسامبر ۲۰۲۶ هم‌تراز شده است. برای نمای تعاملی از Canvas «project deep audit» استفاده کنید.*
