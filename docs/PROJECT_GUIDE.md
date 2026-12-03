# راهنمای کامل پروژه — سامانه فروش بلیت B2B

> **تنها مستند رسمی پروژه.** نسخه انگلیسی: [`PROJECT_GUIDE.en.md`](PROJECT_GUIDE.en.md)  
> هم‌تراز با وضعیت زنده: **۳ دسامبر ۲۰۲۶**  
> مخاطب: مدیر محصول، پشتیبانی، توسعه‌دهنده، و هر کسی که می‌خواهد بفهمد سیستم چطور کار می‌کند.

---

## ۰) فهرست مطالب

| اگر می‌خواهید… | بخش |
|----------------|-----|
| بفهمید سیستم چیست | ۱ |
| ببینید با چه تکنولوژی‌هایی ساخته شده | ۲ |
| سه پنل و مرز مسئولیت | ۳ |
| جریان فروش با مثال پول | ۴ |
| معماری لایه‌لایه و نمودارها | ۵ |
| فرانت‌اند و فرم‌ها | ۶ |
| بک‌اند، سرویس‌ها، کنترلرها، صف | ۷ |
| شهرها، مسیرها و sync داده | ۸ |
| دیتابیس و Foreign Key | ۹ |
| سلامت عملیات بعد از FK | ۱۰ |
| امنیت | ۱۱ |
| گزارش سیستم و ردیابی عملیات | ۱۲ |
| وضعیت فازها و MVP | ۱۳ |
| راه‌اندازی و حساب تست | ۱۴ |
| فایل‌های کلیدی کد | ۱۵ |
| جمع‌بندی | ۱۶ |

**واژه‌های سخت را عمداً ساده نوشته‌ایم.** مثلاً به‌جای «ممیزی» می‌گوییم **بررسی کامل سیستم**.

---

## ۱) معرفی ساده — این سامانه چیست؟

### مثال انسانی

تصور کنید یک **ایستگاه مرکزی فروش بلیت اتوبوس** دارید با سه اتاق جدا:

| اتاق | نام پنل در سیستم | کار روزمره |
|------|------------------|------------|
| اتاق نظارت | **Admin** (`/admin`) | تأیید شرکت‌ها و آژانس‌ها، تأیید شارژ پول، شهرها، نقش‌ها، گزارش‌ها |
| اتاق شرکت حمل | **Transport** (`/transport`) | اتوبوس، راننده، مسیر، ترمینال، ساخت سفر، نقشه صندلی، مانیفست |
| اتاق آژانس فروش | **Agency** (`/agency`) | جستجوی سفر، انتخاب صندلی، صدور بلیت از کیف‌پول، کارکنان، احراز هویت |

همه اتاق‌ها از یک **دفتر مرکزی نرم‌افزاری** (Laravel) و یک **انبار داده** (MySQL) استفاده می‌کنند.

### یک‌خط تخصصی

پلتفرم **B2B فروش بلیت اتوبوس** روی **Laravel 12 + Inertia/React (RTL)** با سه پنل جدا، کیف‌پول آژانس، صف پس‌زمینه برای اعلان/PDF، و دیتابیس **InnoDB با ۸۶ Foreign Key**.

### وضعیت فعلی (اعداد زنده تقریبی دسامبر ۲۰۲۶)

| مورد | مقدار |
|------|--------|
| جداول دیتابیس | ۴۷ · همه InnoDB |
| Foreign Key واقعی | ۸۶ (بدون رکورد یتیم روی FKها) |
| صفحات React (Inertia) | ~۱۴۸ |
| کنترلرها | ~۶۶ |
| سرویس‌های عملیاتی | ~۱۵ |
| Jobهای صف | ۹ |
| بلیت‌ها در دمو | ۳۲۶ |
| صندلی‌های trip_seats | ~۱۶٬۳۰۳ |
| تراکنش کیف‌پول | ~۳۴۱ |

---

## ۲) تکنولوژی‌ها و استک ساخت پروژه

### ۲.۱ بک‌اند

| جزء | نسخه / ابزار | نقش |
|-----|--------------|-----|
| زبان | PHP **^8.2** | اجرای سرور |
| فریم‌ورک | **Laravel 12** | روت، Eloquent، صف، زمان‌بندی، Auth |
| SPA bridge | **Inertia Laravel ^2** | اتصال کنترلر به صفحات React بدون API جدا برای UI |
| Auth API | Laravel Sanctum ^4 | توکن/نشست API در صورت نیاز |
| PDF بلیت | mPDF ^8 | تولید فایل بلیت |
| تصویر | Intervention Image ^3 | پردازش آپلود |
| اکسل | PhpSpreadsheet | گزارش/خروجی |
| مسیر نام‌دار JS | Ziggy ^2 | دسترسی به نام روت‌های Laravel از فرانت |
| تست | PHPUnit ^11 | تست واحد/ویژگی |
| توسعه | Breeze, Pint, Sail, Pail | اسکلت Auth، فرمت کد، Docker اختیاری |

### ۲.۲ فرانت‌اند

| جزء | نسخه / ابزار | نقش |
|-----|--------------|-----|
| UI runtime | **React 18** + React DOM | صفحات پنل‌ها |
| Inertia client | **@inertiajs/react ^2** | ناوبری و props از سرور |
| باندلر | **Vite 7** + laravel-vite-plugin | build/dev |
| استایل | **Tailwind CSS 3** + forms plugin | RTL و UI |
| آیکون | lucide-react, react-icons | آیکون‌ها |
| نقشه | Leaflet + react-leaflet | نمایش جغرافیایی در صورت نیاز |
| تاریخ | react-multi-date-picker | انتخاب تاریخ (جلالی در UX عملیاتی) |
| چاپ | react-to-print | چاپ از مرورگر |
| چارت | recharts | داشبورد/گزارش |
| HTTP | axios | درخواست‌های کمکی + CSRF |

### ۲.۳ داده و زیرساخت زمان اجرا

| جزء | انتخاب پروژه |
|-----|----------------|
| دیتابیس | **MySQL / MariaDB · InnoDB** (۴۷ جدول، ۸۶ FK) |
| صف | `QUEUE_CONNECTION=database` + `after_commit=true` |
| نشست | درایور دیتابیس/فایل طبق `.env`؛ در production پیشنهاد `SESSION_ENCRYPT=true` |
| زمان‌بندی | `php artisan schedule:work` (hold منقضی، بلیت pending، سفر روزانه، …) |
| لوکالیزه UI | فارسی / RTL |

### ۲.۴ ساختار پوشه‌های مهم

```
app/Http/Controllers/{Admin,Agency,Transport}/
app/Services/          ← منطق دامنه (Wallet, Booking, Seat, …)
app/Jobs/              ← کار پس‌زمینه
app/Support/           ← TripCascadeDeleter, ForeignKeyMigrator, CityDisplay, …
app/Models/
resources/js/Pages/{Admin,Agency,Transport}/
resources/js/Layouts/
routes/web.php
database/migrations/
database/seeders/
database/data/afghanistan_cities.php
docs/PROJECT_GUIDE.md  ← همین سند (و نسخه انگلیسی)
```

---

## ۳) سه پنل — مرز مسئولیت (خیلی مهم)

**قاعده طلایی:** Admin نباید CRUD ناوگان/مسیر/ترمینال بسازد؛ آن‌ها مال Transport هستند. Admin فقط **تأیید، نظارت، شهر مرجع، نقش، پول**.

```mermaid
flowchart LR
  subgraph AdminPanel[پنل نظارت Admin]
    A1[تأیید KYC / verification]
    A2[تأیید شارژ کیف‌پول]
    A3[شهرها و نقش‌ها]
    A4[گزارش سیستم و مالی]
  end

  subgraph TransportPanel[پنل شرکت حمل Transport]
    T1[ناوگان و راننده]
    T2[مسیر و ترمینال]
    T3[سفر و صندلی]
    T4[مانیفست و لغو سفر]
  end

  subgraph AgencyPanel[پنل آژانس Agency]
    G1[جستجو سفر]
    G2[صدور بلیت]
    G3[کیف‌پول]
    G4[کارکنان و KYC]
  end

  TransportPanel -->|سفر آماده فروش| AgencyPanel
  AgencyPanel -->|درخواست شارژ| AdminPanel
  TransportPanel -->|مدارک شرکت| AdminPanel
  AgencyPanel -->|مدارک آژانس| AdminPanel
  AdminPanel -->|تأیید| TransportPanel
  AdminPanel -->|تأیید + اعتبار| AgencyPanel
```

### نقش‌های کاربری (RBAC)

| پنل | نقش‌های رایج |
|-----|----------------|
| Admin | `admin`, `super_admin` |
| Transport | `transport_admin`, `transport_manager` |
| Agency | `agency_manager`, `agency_agent`, `agency_counter` |

**مثال انسانی:** مثل کلید اتاق‌ها — هر نقش فقط درهای مربوط به خودش را باز می‌کند. Middleware `role` جلوی ورود به پنل اشتباه را می‌گیرد. نقش `super_admin` فقط پنل Admin را باز می‌کند (نه Agency/Transport).

### جریان اصلی کسب‌وکار (MVP)

1. Transport register → مدارک verification → Admin approve  
2. Transport: ناوگان + مسیر + ترمینال + سفر  
3. Agency register → KYC → Admin approve  
4. Agency wallet topup → Admin approve  
5. Agency: search → seats → batch book → PDF  
6. Transport: manifest / trip status  
7. Admin: oversight / تسویه / گزارش سیستم  

---

## ۴) جریان کسب‌وکار از صفر تا بلیت (با مثال پول)

### ۴.۱ مسیر شاد (Happy Path)

```mermaid
sequenceDiagram
  participant C as شرکت حمل
  participant AD as Admin
  participant AG as آژانس
  participant W as کیف‌پول
  participant T as سفر/صندلی

  C->>AD: ثبت‌نام + مدارک
  AD->>C: تأیید verification
  C->>T: ساخت مسیر، ترمینال، سفر، صندلی
  AG->>AD: ثبت‌نام + KYC
  AD->>AG: تأیید آژانس
  AG->>AD: درخواست شارژ مثلاً ۱۰٬۰۰۰
  AD->>W: تأیید → credit با مرجع یکتا
  AG->>T: جستجو → hold صندلی
  AG->>W: صدور بلیت → debit
  C->>C: مانیفست / وضعیت سفر
  AD->>AD: تسویه و گزارش
```

### ۴.۲ مثال عددی

1. آژانس «آریا» کیف‌پولش **۰** است.
2. درخواست شارژ **۵٬۰۰۰** می‌دهد → Admin تأیید می‌کند.
3. سیستم یک ردیف `wallet_transactions` با نوع **credit** و مرجع مثل `topup_credit:17` می‌سازد. موجودی = ۵٬۰۰۰.
4. آژانس برای سفر کابل→هرات ۲ صندلی می‌گیرد؛ قیمت هر کدام ۱٬۲۰۰.
5. با تأیید بلیت، **debit** زده می‌شود؛ موجودی ≈ ۲٬۶۰۰.
6. اگر بلیت لغو شود، پول برمی‌گردد (reverse/refund طبق سرویس).

### ۴.۳ چه چیزی هم‌زمان و چه چیزی بعداً؟

| کار | زمان اجرا | چرا |
|-----|-----------|-----|
| کم/زیاد کردن کیف‌پول | **فوری داخل تراکنش DB** | پول نباید بعداً گم شود |
| قفل/claim صندلی | **فوری** | صندلی دوبار فروخته نشود |
| تأیید/لغو بلیت مالی | **فوری** | یکپارچگی فروش |
| پیامک/ایمیل اعلان | **صف پس‌زمینه** | کاربر معطل نشود |
| ساخت PDF بلیت | **صف** `pdf` | سنگین است |
| آزادسازی hold منقضی | **هر دقیقه در صف inventory** | تمیزکاری دوره‌ای |

**مثال انسانی:** وقتی پول از جیب آژانس کم می‌شود مثل پرداخت با کارت در باجه است — همان لحظه قطعی. چاپ بلیت و پیامک را می‌توان به اتاق پشتی سپرد.

### ۴.۴ جریان فرانت ↔ بک (عملیات مالی کلیدی)

1. آژانس: Hold صندلی → `SeatInventoryService` → ایجاد بلیت (`BookingController@store/storeBatch`) → تأیید (`BookingService@confirmBooking` + `WalletService@debit`)
2. آژانس: درخواست شارژ → `TopupService@create` → Admin تأیید → `approve` → `WalletService@credit`
3. آژانس/Transport: لغو بلیت → `BookingService@cancelBooking` (+ refund)
4. Transport: لغو سفر → `TripController@cancel` (+ لغو بلیت‌های فعال از مسیر رسمی)
5. Admin: تسویه → `SettlementService` · تطبیق → `ReconciliationService`

همه این مسیرها با `correlation_id` در گزارش سیستم قابل پیگیری‌اند.

---

## ۵) معماری لایه‌لایه

### ۵.۱ نمای کلی سیستم (بدون مسیر عمومی فروش /bus)

```mermaid
flowchart TB
  subgraph Clients[مرورگر کاربران RTL]
    A[Admin]
    G[Agency]
    T[Transport]
  end

  subgraph Edge[لایه ورودی]
    R[مسیرهای web.php]
    MW[میانی‌افزارها:<br/>auth · نقش · تأیید هویت · CSRF · هدر امنیتی]
  end

  subgraph App[لایه برنامه Laravel 12]
    CTRL[کنترلرها]
    SVC[سرویس‌های دامنه]
    JOB[Jobهای پس‌زمینه]
  end

  subgraph Data[لایه داده MySQL InnoDB]
    DB[(۴۷ جدول · ۸۶ FK)]
    Q[(جدول jobs / failed_jobs)]
    SESS[(sessions / cache)]
  end

  A --> R
  G --> R
  T --> R
  R --> MW
  MW --> CTRL
  CTRL --> SVC
  SVC --> DB
  SVC -->|بعد از commit موفق| JOB
  JOB --> Q
  JOB --> SVC
  MW --> SESS
```

### ۵.۲ لایه‌های درخواست HTTP

```mermaid
flowchart LR
  REQ[درخواست مرورگر] --> CSRF{توکن CSRF؟}
  CSRF -->|نه| DENY[رد]
  CSRF -->|بله| AUTH{نشست لاگین؟}
  AUTH -->|نه| LOGIN[صفحه ورود]
  AUTH -->|بله| ROLE{نقش درست؟}
  ROLE -->|نه| FORBID[۴۰۳]
  ROLE -->|بله| VER{آژانس/شرکت تأیید شده؟}
  VER -->|نه| LOCK[قفل پنل]
  VER -->|بله| VAL[اعتبارسنجی فرم]
  VAL --> SVC2[سرویس + تراکنش DB]
  SVC2 --> OK[پاسخ موفق]
  SVC2 --> QUEUE[صف side-effect]
```

### ۵.۳ لایه‌های دامنه داده

```mermaid
flowchart TB
  subgraph L0[لایه ۰ — هویت و دسترسی]
    U[users]
    R[roles / permissions]
  end

  subgraph L1[لایه ۱ — مرجع مشترک]
    P[provinces / cities]
  end

  subgraph L2[لایه ۲ — بازیگران کسب‌وکار]
    CO[companies شرکت حمل]
    AG[agencies آژانس]
  end

  subgraph L3[لایه ۳ — دارایی حمل]
    RT[routes]
    TM[terminals]
    VH[vehicles / drivers]
    SCH[trip_schedules]
  end

  subgraph L4[لایه ۴ — موجودی فروش]
    TR[trips]
    TS[trip_seats]
  end

  subgraph L5[لایه ۵ — فروش و پول]
    BK[bookings]
    WT[wallet_transactions]
    TP[topup_requests]
    ST[settlement_runs]
  end

  L0 --> L2
  L1 --> L3
  L2 --> L3
  L3 --> L4
  L4 --> L5
  L2 --> L5
```

### ۵.۴ چرخه پول و بلیت

```mermaid
erDiagram
  AGENCIES ||--o{ USERS : دارد
  AGENCIES ||--o{ BOOKINGS : میفروشد
  AGENCIES ||--o{ WALLET_TRANSACTIONS : دفترکل
  AGENCIES ||--o{ TOPUP_REQUESTS : درخواستشارژ
  COMPANIES ||--o{ TRIPS : اجرامیکند
  COMPANIES ||--o{ ROUTES : دارد
  TRIPS ||--o{ TRIP_SEATS : موجودی
  TRIPS ||--o{ BOOKINGS : فروختهروی
  BOOKINGS }o--|| TRIP_SEATS : اشغال
  BOOKINGS }o--o| WALLET_TRANSACTIONS : پرداختاز
  BOOKINGS }o--o| SETTLEMENT_RUNS : تسویهدر
```

---

## ۶) فرانت‌اند — صفحات، فرم‌ها، تجربه کاربری

### ۶.۱ الگوی کلی

- **Inertia + React 18 + Vite + Tailwind**
- Layout جدا: `AdminLayout` / `TransportLayout` / `AgencyLayout`
- RTL و تاریخ جلالی در فرم‌های عملیاتی
- ارسال حساس با `csrfFetch` / هدر XSRF
- قانون توسعه: قبل از لینک منو، **route + controller + صفحه Inertia** با هم بیایند؛ لینک خالی نگذارید

### ۶.۲ پنل Admin

داشبورد، آژانس‌ها (تأیید/رد/تعلیق/KYC)، شرکت‌های حمل + verification، کاربران، نقش‌ها، لاگ فعالیت، **گزارش سیستم**، ورود به‌جای آژانس (impersonation محدود)، کیف‌پول و topup، گردش تأیید مبلغ، سفرها/بلیت‌ها/مانیفست (عمدتاً خواندنی)، شهرها، مالی تسویه/تطبیق، پشتیبانی.

**کنترلرهای نمونه:** Dashboard, AgencyManagement, User, Role, WalletManagement, ApprovalWorkflow, Finance, Booking, Trip, City, Manifest, TransportCompany, AuditLog, SystemReport, Impersonation, Report, SupportTicket.

### ۶.۳ پنل Transport

ثبت‌نام و مدارک، ناوگان (اتوبوس/راننده/تعمیرات)، مسیر و توقف، ترمینال، برنامه زمانی، سفر (ساخت/ویرایش/نقشه صندلی/مانیفست/لغو)، موجودی، قیمت/کمیسیون پایه، کارکنان، گزارش، برنامه‌ریزی، پشتیبانی.

**کنترلرهای نمونه:** Dashboard, Trip, TripSchedule, Schedule, Fleet, Route, Terminal, Inventory, Booking, Finance, Staff, Verification, Operations, Planning, Pricing, Report, Settings, Support, TransportRegistration.

### ۶.۴ پنل Agency

داشبورد، **ویزارد صدور بلیت** (جستجو → صندلی → مسافر → ثبت با `idempotency_key`)، لیست/جزئیات/PDF بلیت، hold، کیف‌پول و درخواست شارژ + آپلود فیش، کارکنان، KYC چندتصویری، گزارش، پشتیبانی.

**کنترلرهای نمونه:** Dashboard, Booking, Hold, Wallet, Staff, UserManagement, Kyc, Report, Support, Profile, AgencyRegistration.

### ۶.۵ فرم‌های حساس

**صدور گروهی بلیت**

- ورودی: سفر، صندلی‌ها، مسافر، `idempotency_key` اجباری، پرداخت فقط کیف‌پول  
- ممنوع از سمت کلاینت: دستکاری تخفیف/مالیات/قیمت  
- سرور قیمت را از صندلی/سفر می‌گیرد و مالکیت آژانس را چک می‌کند

**شارژ کیف‌پول**

- مبلغ، روش پرداخت، تصویر فیش، اولویت  
- بعد از ثبت: Job اعلان  
- تأیید Admin: قفل ردیف → credit با مرجع یکتا `topup_credit:{id}`

**لغو سفر (Transport)**

- انتخاب سفر/تاریخ‌ها → لغو بلیت‌های فعال از مسیر رسمی `BookingService`

---

## ۷) بک‌اند — سرویس‌ها، صف، کانال ورودی

### ۷.۱ سرویس‌های قلب سیستم

| سرویس | کار به زبان ساده | فنی |
|--------|------------------|-----|
| `WalletService` | دفترکل پول آژانس | credit/debit/reverse + `lockForUpdate` + unique `(agency_id,reference)` |
| `TopupService` | درخواست و تأیید شارژ | create/approve/reject + اعلان صف |
| `BookingService` | تأیید و لغو بلیت | confirm/cancel مالی sync |
| `SeatInventoryService` | نگه داشتن و قطعی کردن صندلی | hold/claim/release/expire |
| `SettlementService` | بستن دوره تسویه با شرکت | close/approve/markPaid |
| `ReconciliationService` | جور کردن اختلاف دفترکل | rebuild/adjust/writeOff |
| `ScheduleService` | ساخت سفر از برنامه | + پاکسازی موقت امن |
| `TicketPdfService` | فایل بلیت | از Job pdf |
| `NotificationService` | ایمیل/اعلان | از Job notifications |
| `OperationLogger` | دفترچه ردیابی عملیات | برای گزارش سیستم Admin |
| `TripCascadeDeleter` | حذف سفر بدون شکستن FK | ترتیب وابسته‌ها |

سرویس‌های کمکی بدون اثر مالی مستقیم (فعلاً خارج از لاگ عملیاتی اجباری): SecurityService, FraudDetectionService, ManifestFormatter, LicenseNumberGenerator, و مشابه.

### ۷.۲ صف Laravel (database broker)

`QUEUE_CONNECTION=database` و `after_commit=true`  
یعنی Job فقط وقتی به صف می‌رود که تراکنش پول/فروش **واقعاً commit** شده باشد. هسته مالی عمداً **sync** می‌ماند.

| Job | صف | محرک |
|-----|-----|------|
| ProcessBookingConfirmedJob | notifications | بعد از confirm |
| CacheTicketPdfJob | pdf | از confirm |
| ProcessBookingCancelledJob | notifications | بعد از cancel |
| SendTopupNotificationJob | notifications | create/approve/reject |
| ReleaseExpiredHoldsJob | inventory | هر دقیقه |
| ExpirePendingBookingsJob | inventory | هر دقیقه |
| MarkStaleOperationLogsJob | ops | هر ۵ دقیقه |
| GenerateTripsJob | ops | روزانه |

```bash
php artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default
php artisan schedule:work
```

### ۷.۳ کانال‌های ورودی

| کانال | مسیر | کنترل |
|-------|------|--------|
| Admin | `/admin/*` | auth + نقش admin |
| Transport | `/transport/*` | auth + نقش + verification |
| Agency | `/agency/*`, `/dashboard` | auth + نقش + قفل KYC |
| ثبت‌نام | `/agency/register`, `/transport/register` | مهمان + محدودیت نرخ |
| ورود | `/login` … | مهمان + throttle |
| آپلود تصویر | `/api/upload-image` | auth + CSRF + throttle |
| شهرها | `/api/cities`, `/api/cities/search` | جستجو/لیست فعال |
| ورود به‌جای کاربر | `/admin/impersonation` | فقط admin → فقط کاربر آژانس |

---

## ۸) شهرها، مسیرها و sync داده

سیستم مسیرها از **شناسه شهر (`city_id`)** استفاده می‌کند، نه نام رشته‌ای خام.

```
provinces (ولایت‌ها)
    └── cities (شهرها) ← province_id + province (legacy string)
            └── routes.origin_city_id / routes.destination_city_id
```

### ۸.۱ منبع داده

| فایل | نقش |
|------|-----|
| `database/data/afghanistan_cities.php` | منبع اصلی شهرهای افغانستان |
| `database/seeders/ProvinceSeeder.php` | ۳۴ ولایت — `updateOrCreate` روی `code` |
| `database/seeders/CitySeeder.php` | شهرها — `updateOrCreate` روی `code` |
| `database/seeders/TransportFleetSeeder.php` | ناوگان/مسیر دمو برای `transport@test.com` |

### ۸.۲ فیلدهای مهم

**cities:** `id`, `code` (کلید sync مثلاً `KBL`), `name`, `name_en`, `province_id`, `province` (legacy), مختصات، `is_active`

**routes:** `origin_city_id`, `destination_city_id`, `company_id`, `distance_km`, `estimated_duration_min`

### ۸.۳ نمایش برچسب شهر

کلاس `App\Support\CityDisplay`:

- اگر `name === province` (مرکز ولایت) → فقط نام شهر (مثلاً «هرات»)
- وگرنه → «نام شهر (ولایت)» (مثلاً «غوریان (هرات)»)

فرانت: `resources/js/Components/CityAutocomplete.jsx` — مقدار ارسالی همیشه `origin_city_id` / `destination_city_id`.

### ۸.۴ افزودن شهر جدید

1. رکورد در `database/data/afghanistan_cities.php`
2. `php artisan db:seed --class=CitySeeder --force`
3. شهر در autocomplete ظاهر می‌شود (نیازی به rebuild فرانت نیست)

### ۸.۵ Seed پیشنهادی جغرافیا/ناوگان

```bash
php artisan db:seed --class=ProvinceSeeder --force
php artisan db:seed --class=CitySeeder --force
php artisan db:seed --class=TransportFleetSeeder --force
```

`TransportFleetSeeder` (وابسته به `transport@test.com`): حدود ۵ راننده، ۴ اتوبوس، ۸ مسیر با `city_id`.

---

## ۹) دیتابیس — یکپارچگی و Foreign Key

### ۹.۱ خلاصه

| متریک | مقدار |
|--------|--------|
| Engine | همه **InnoDB** |
| FK | **۸۶** → SET NULL ≈۴۵ · RESTRICT ≈۲۹ · CASCADE ≈۱۲ |
| رکورد یتیم روی FKها | **۰** (آخرین بررسی) |

### ۹.۲ قواعد انسانی قفل‌های رابطه

| نوع FK | یعنی چه؟ | مثال |
|--------|----------|------|
| **RESTRICT** | تا بچه هست، پدر را حذف نکن | نمی‌توان آژانسی که بلیت دارد را پاک کرد |
| **SET NULL** | اگر پدر رفت، ارجاع فرزند خالی شود | حذف کاربر → فیلد «تأییدکننده» null |
| **CASCADE** | با پدر، بچه‌های وابسته هم بروند | با حذف بلیت، مسافرهای همان بلیت پاک می‌شوند |

### ۹.۳ حذف سفر به‌صورت اصولی

ابزار `TripCascadeDeleter` ترتیب را رعایت می‌کند:

1. پاک کردن `scan_logs` وابسته به بلیت‌ها  
2. آزاد کردن ارجاع تیکت پشتیبانی  
3. حذف مانیفست‌ها / holdها  
4. حذف بلیت‌ها (مسافر و رویداد با CASCADE)  
5. حذف `trip_seats` و seats قدیمی  
6. حذف خود سفر  

**دیگر از خاموش‌کردن FK (`FOREIGN_KEY_CHECKS=0`) در حذف سفر استفاده نمی‌شود.**

نکته مدل: `Booking::seat()` هنوز به جدول legacy `seats` می‌رود؛ FK واقعی روی `trip_seats` است — در کد عملیاتی از `tripSeat()` استفاده کنید.

### ۹.۴ گروه جداول

- هویت: users, roles, permissions, sessions  
- جغرافیا: provinces, cities  
- حمل: companies, routes, terminals, vehicles, drivers, trip_schedules, trips, trip_seats  
- فروش: bookings, booking_passengers, booking_events, booking_holds, manifests  
- پول: wallet_transactions, topup_requests, wallet_limits, settlement_runs, reconciliation_*  
- سیستم: operation_logs, audit_logs, jobs, support_tickets  

عمداً بدون FK: فیلدهای polymorphic مثل `entity_id` و بعضی varcharها مثل `parent_transaction_id`.

---

## ۱۰) سلامت عملیات بعد از FK

حکم آخرین پروب زنده (همه rollback): **`healthy: true`**.

جریان فروش / کیف‌پول / لغو بلیت / hold صندلی / شارژ / حذف سفر **FK-safe** کار می‌کند. حذف‌های خطرناک یا گارد شده‌اند یا از `TripCascadeDeleter` استفاده می‌کنند.

| تست | انتظار | نتیجه نمونه |
|-----|--------|-------------|
| TripCascadeDeleter با/بدون بلیت | OK | OK |
| Wallet credit/debit | OK | OK |
| Seat hold/release | OK | OK |
| Booking cancel | OK | OK |
| Topup create | OK | OK |
| Insert booking معتبر + delete | OK | OK |
| Insert seat یتیم | FK_BLOCKED | FK_BLOCKED |
| حذف route در حال استفاده | FK_BLOCKED | FK_BLOCKED |

رفع‌های مهم این دوره:

1. `TripCascadeDeleter` و حذف `FOREIGN_KEY_CHECKS=0` از `TripController::destroy`  
2. دستورات cleanup سفر + `ScheduleService::cleanupTemporaryTrips` → CascadeDeleter  
3. گارد کاهش `total_seats` وقتی هر بلیتی وجود دارد  
4. گارد/catch روی حذف Staff/Profile/User/Agency/Route/Vehicle برای RESTRICT  
5. Jobهای `afterCommit` سازگار با Laravel 12  

---

## ۱۱) امنیت — چه چیزی به‌کار گرفته شده؟

### ۱۱.۱ دفاع‌های فعال

| لایه | چه می‌کند | مثال انسانی |
|------|-----------|-------------|
| Session login | ورود با کوکی امن نشست | کارت پرسنلی ورود به اتاق |
| CSRF | فرم جعلی از سایت دیگر رد می‌شود | کسی از بیرون شارژ را به نام شما تأیید نمی‌کند |
| Role middleware | پنل اشتباه قفل است | اپراتور آژانس وارد Admin نمی‌شود |
| Verification / KYC lock | تا تأیید Admin، عملیات محدود | مغازه تا مجوز نگیرد فروش کامل ندارد |
| Security headers + CSP | XFO، nosniff، Referrer، HSTS، CSP | iframe/اسکریپت بیگانه سخت‌تر می‌شود |
| Permission روی route حساس | wallet / booking / KYC / impersonation | صندوق‌دار مثلاً نمی‌تواند بلیت را لغو کند |
| hold_token فقط برای مالک | `SeatMapPresenter` | آژانس دیگر توکن hold را نمی‌بیند |
| super_admin فقط Admin | بدون bypass به Agency/Transport | کلید اصلی فقط اتاق نظارت |
| Login/Register throttle | محدودیت تلاش | جلوگیری از حدس رمز |
| Wallet lockForUpdate | قفل ردیف هنگام تغییر موجودی | دو نفر همزمان موجودی را خراب نکنند |
| Unique reference کیف‌پول | دوبار شارژ/کسر با یک کد مرجع نزن | کلیک دوبار = یک تراکنش |
| Idempotency بلیت | کلید یکتای ارسال فرم | قطع اینترنت وسط ثبت → تکرار بی‌خطر |
| Agency scope | confirm/cancel فقط بلیت خود آژانس | آژانس همسایه بلیت شما را لغو نکند |
| Queue after_commit | اعلان بعد از موفقیت واقعی پول | پیام «پرداخت شد» قبل از ثبت واقعی نیاید |
| آپلود محدود | mime/size + پیشوند مسیر حذف | فایل خطرناک یا مسیر دلخواه سخت‌تر می‌شود |
| Impersonation محدود | فقط به کاربران آژانس | Admin نمی‌تواند هر حسابی را بدزدد |
| FK دیتابیس | جلوگیری از داده یتیم/حذف خطرناک | لایه آخر دفاع یکپارچگی |

### ۱۱.۲ نقشه دفاع درخواست

```mermaid
flowchart LR
  R[درخواست] --> C[CSRF]
  C --> A[نشست]
  A --> O[نقش]
  O --> V[تأیید هویت پنل]
  V --> F[اعتبارسنجی فیلد]
  F --> S[سرویس + تراکنش]
  S --> D[InnoDB + FK]
  S --> Q[صف after_commit]
```

### ۱۱.۳ ریسک‌های باز / بسته‌شده

| شدت | موضوع | وضعیت |
|-----|--------|--------|
| — | افشای `hold_token` در نقشه صندلی | **رفع شد** |
| — | `permission` روی routeهای مالی/حساس | **رفع شد** |
| — | `super_admin` همه پنل‌ها | **رفع شد** (فقط Admin) |
| — | CSP / رمزنگاری نشست در production | **رفع شد** |
| بالا | حذف فایل آپلود بدون مالکیت | باز (عمداً خارج از این دور) |
| متوسط | KYC/فیش روی دیسک عمومی | باز (عمداً خارج از این دور) |
| متوسط | `APP_DEBUG` در local | باز (عمداً)؛ در سرور واقعی `false` |

نکته شناخته‌شده قدیمی: CSRF دوباره فعال است؛ آپلود تصویر مسیر اختصاصی دارد و باید همیشه با CSRF+auth بماند.

---

## ۱۲) گزارش سیستم و ردیابی عملیات

هدف: بفهمیم آیا «فروش ثبت شد ولی پول کم نشد» یا برعکس.

| جزء | مسیر |
|-----|------|
| جدول | `operation_logs` |
| مدل | `app/Models/OperationLog.php` |
| سرویس | `OperationLogger` |
| صفحه Admin | `/admin/system-reports` |
| کنترلر | `Admin\SystemReportController` |

وضعیت‌ها: `started` → `success` | `failed` | `cancelled` | `partial`  
عملیات نیمه‌تمام قدیمی‌تر از حدود ۵ دقیقه هنگام باز شدن گزارش (و با Job دوره‌ای) به سمت شکست نزدیک می‌شوند.

### پوشش لاگ عملیاتی

| سرویس / کنترلر | عملیات لاگ‌شده | پنل |
|----------------|----------------|-----|
| WalletService | credit/debit, reverse | agency / admin |
| TopupService | create / approve / reject | agency / admin |
| BookingService | confirm / cancel | agency / transport / admin |
| SeatInventoryService | hold / release / claim | agency |
| SettlementService | close / approve / markPaid | admin |
| ReconciliationService | rebuild / adjust / writeOff | admin |
| Agency BookingController | store / storeBatch | agency |
| Transport TripController | cancel | transport |

---

## ۱۳) وضعیت فازها و MVP

فازهای ۰ تا ۴ برای MVP تکمیل شده‌اند:

| فاز | تمرکز | وضعیت |
|-----|--------|--------|
| ۰ | پاکسازی و هم‌راستا کردن پایه | انجام شده |
| ۱ | MVP فروش آژانس (جستجو، صندلی، بلیت، PDF، کیف‌پول) | انجام شده |
| ۲ | عملیات Transport (ناوگان، مسیر، ترمینال، سفر، مانیفست) | انجام شده |
| ۳ | مالی / گزارش / تسویه / گزارش سیستم | انجام شده |
| ۴ | پیشرفته (صفحات پایه surge/integration و مشابه) | صفحات پایه؛ محصول عمیق کامل نیست |

### آماده / نزدیک به آماده

- **Admin:** Agencies, Users, Roles (جز Show کامل)، Wallet, Cities, Bookings R/O, Trips R/O, Manifests, Audit, Impersonation, Transport companies, System reports  
- **Transport:** Register, Verification, Fleet, Routes, Terminals, Trips lifecycle, Staff  
- **Agency:** Bookings create/list/show/PDF, Wallet, Staff/Permissions, KYC, Register  

**قوانین توسعه:**

1. قبل از منوی جدید: route + controller + Inertia page با هم.  
2. فیچر خیلی پیشرفته (API channels، surge عمیق) بدون تصمیم محصول عمیق نشود.  
3. تکرار را ادغام کن: یک جریان KYC، یک سیستم schedule، یک مانیفست canonical.  

---

## ۱۴) راه‌اندازی، تست دستی، دستورات

### حساب‌های تست (بعد از `migrate:fresh --seed`)

| پنل | ایمیل | رمز |
|-----|--------|-----|
| Admin | superadmin@example.com | password |
| Agency | agency@test.com | password |
| Transport | transport@test.com | password |

داده‌های دمو هماهنگ (`CoordinatedDemoSeeder`): شهرهای افغانستان، ناوگان/مسیر/ترمینال واقعی، **۱۴ روز گذشته + امروز + ۱۴ روز آینده** با بلیت/کیف‌پول/تسویه/مانیفست هم‌تراز بین سه پنل.

### تست سریع صدور بلیت

1. ورود با `agency@test.com` / `password`  
2. صدور بلیت → مثلاً مبدا **کابل** مقصد **هرات**  
3. تاریخ امروز یا تا ۳۰ روز آینده  
4. صندلی + صدور (موجودی کیف در دمو کافی است)

### دستورات حیاتی

```bash
php artisan migrate
php artisan db:seed
php artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default
php artisan schedule:work
php artisan config:clear
php artisan cache:clear
php artisan route:clear
```

بدون worker، جاب‌ها در جدول `jobs` می‌مانند و اعلان/PDF ساخته نمی‌شوند.

---

## ۱۵) فایل‌های کلیدی کد

| موضوع | مسیر |
|--------|------|
| روت‌ها | `routes/web.php` |
| پول | `app/Services/WalletService.php`, `TopupService.php`, `BookingService.php` |
| صندلی | `app/Services/SeatInventoryService.php` |
| حذف سفر امن | `app/Support/TripCascadeDeleter.php` |
| FK helper | `app/Support/ForeignKeyMigrator.php` |
| نمایش شهر | `app/Support/CityDisplay.php` |
| نقشه صندلی امن | `app/Support/SeatMapPresenter.php` (یا مسیر معادل پروژه) |
| صف | `app/Jobs/*`, `config/queue.php` |
| داده شهر | `database/data/afghanistan_cities.php` |
| قانون معماری Cursor | `.cursor/rules/project-architecture.mdc` |
| مستند رسمی | `docs/PROJECT_GUIDE.md` · `docs/PROJECT_GUIDE.en.md` |

---

## ۱۶) جمع‌بندی یک‌صفحه‌ای

1. سه پنل با مرز روشن: نظارت / حمل / فروش.  
2. استک: Laravel 12 + Inertia/React 18 + Vite + Tailwind + MySQL InnoDB.  
3. پول و صندلی **هم‌زمان و قطعی**؛ اعلان و PDF **بعداً در صف**.  
4. دیتابیس InnoDB + ۸۶ FK واقعی؛ حذف سفر با CascadeDeleter.  
5. شهرها با `city_id`؛ مسیرها به cities وصل‌اند.  
6. امنیت چندلایه (ورود، CSRF، نقش، قفل تأیید، permission، قفل ردیف کیف، یکتایی مرجع، CSP، FK).  
7. گزارش سیستم برای پیدا کردن مغایرت عملیات.  
8. **همین فایل تنها منبع مستند پروژه است** (به‌همراه نسخه انگلیسی هم‌تراز).

*آخرین هم‌ترازی با کد/دیتابیس: دسامبر ۲۰۲۶.*
