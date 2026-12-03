# راهنمای کامل پروژه — سامانه فروش بلیت B2B

> نسخه هم‌تراز با وضعیت زنده: **۳ دسامبر ۲۰۲۶**  
> مخاطب: مدیر محصول، پشتیبانی، توسعه‌دهنده، و هر کسی که می‌خواهد بفهمد سیستم چطور کار می‌کند.  
> نمای تعاملی کنار چت Cursor: canvas `project-guide.canvas.tsx`

---

## ۰) این سند چیست؟

این فایل **معرفی کامل سامانه** است: از زبان ساده تا جزئیات فنی، با مثال عددی، نمودار لایه‌ای، قابلیت‌ها، امنیت، دیتابیس، صف کارها، و جریان فروش.

| اگر می‌خواهید… | بروید به بخش… |
|----------------|---------------|
| بفهمید سیستم اصلاً چیست | ۱ |
| ببینید سه پنل چه کاری می‌کنند | ۲ |
| جریان فروش را با مثال پول دنبال کنید | ۳ |
| معماری لایه‌لایه و چارت‌ها | ۴ |
| فرانت‌اند و فرم‌ها | ۵ |
| بک‌اند، سرویس‌ها، صف | ۶ |
| دیتابیس و قفل‌های رابطه‌ای (FK) | ۷ |
| امنیت به‌کاررفته و ریسک‌ها | ۸ |
| گزارش سیستم و ردیابی عملیات | ۹ |
| حساب تست و راه‌اندازی | ۱۰ |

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

## ۲) سه پنل — مرز مسئولیت (خیلی مهم)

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

**مثال انسانی:** مثل کلید اتاق‌ها — هر نقش فقط درهای مربوط به خودش را باز می‌کند. Middleware `role` جلوی ورود به پنل اشتباه را می‌گیرد.

---

## ۳) جریان کسب‌وکار از صفر تا بلیت (با مثال پول)

### ۳.۱ مسیر شاد (Happy Path)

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

### ۳.۲ مثال عددی (قابل فهم)

1. آژانس «آریا» کیف‌پولش **۰** است.
2. درخواست شارژ **۵٬۰۰۰** می‌دهد → Admin تأیید می‌کند.
3. سیستم یک ردیف `wallet_transactions` با نوع **credit** و مرجع مثل `topup_credit:17` می‌سازد. موجودی = ۵٬۰۰۰.
4. آژانس برای سفر کابل→هرات ۲ صندلی می‌گیرد؛ قیمت هر کدام ۱٬۲۰۰.
5. با تأیید بلیت، دو بار **debit** (یا یک batch مرتبط) زده می‌شود؛ موجودی ≈ ۲٬۶۰۰.
6. اگر بلیت لغو شود، پول برمی‌گردد (reverse/refund طبق سرویس).

### ۳.۳ چه چیزی هم‌زمان و چه چیزی بعداً؟

| کار                  | زمان اجرا                    | چرا                     |
| -------------------- | ---------------------------- | ----------------------- |
| کم/زیاد کردن کیف‌پول | **فوری داخل تراکنش DB**      | پول نباید بعداً گم شود  |
| قفل/claim صندلی      | **فوری**                     | صندلی دوبار فروخته نشود |
| تأیید/لغو بلیت مالی  | **فوری**                     | یکپارچگی فروش           |
| پیامک/ایمیل اعلان    | **صف پس‌زمینه**              | کاربر معطل نشود         |
| ساخت PDF بلیت        | **صف** `pdf`                 | سنگین است               |
| آزادسازی hold منقضی  | **هر دقیقه در صف inventory** | تمیزکاری دوره‌ای        |

**مثال انسانی:** وقتی پول از جیب آژانس کم می‌شود، مثل پرداخت با کارت در باجه است — همان لحظه قطعی می‌شود. چاپ بلیت و پیامک را می‌توانید به اتاق پشتی بسپارید.

---

## ۴) معماری لایه‌لایه (چارت‌های اصولی)

### ۴.۱ نمای کلی سیستم (بدون مسیر عمومی /bus)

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

### ۴.۲ لایه‌های درخواست HTTP (از ورود تا ذخیره)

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

### ۴.۳ لایه‌های دامنه داده (از مرجع تا فروش)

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

### ۴.۴ چرخه پول و بلیت (منطقی)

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

## ۵) فرانت‌اند — صفحات، فرم‌ها، تجربه کاربری

### ۵.۱ الگوی کلی

- **Inertia + React 18 + Vite + Tailwind**
- Layout جدا: `AdminLayout` / `TransportLayout` / `AgencyLayout`
- RTL و تاریخ جلالی در فرم‌های عملیاتی
- ارسال حساس با `csrfFetch` / هدر XSRF

### ۵.۲ پنل Admin — قابلیت‌ها

داشبورد، آژانس‌ها (تأیید/رد/تعلیق/KYC)، شرکت‌های حمل + verification، کاربران، نقش‌ها، لاگ فعالیت، **گزارش سیستم**، ورود به‌جای آژانس (impersonation محدود)، کیف‌پول و topup، گردش تأیید مبلغ، سفرها/بلیت‌ها/مانیفست (عمدتاً خواندنی)، شهرها، مالی تسویه/تطبیق، پشتیبانی.

### ۵.۳ پنل Transport — قابلیت‌ها

ثبت‌نام و مدارک، ناوگان (اتوبوس/راننده/تعمیرات)، مسیر و توقف، ترمینال، برنامه زمانی، سفر (ساخت/ویرایش/نقشه صندلی/مانیفست/لغو)، موجودی، قیمت/کمیسیون پایه، کارکنان، گزارش، برنامه‌ریزی، پشتیبانی.

### ۵.۴ پنل Agency — قابلیت‌ها

داشبورد، **ویزارد صدور بلیت** (جستجو → صندلی → مسافر → ثبت با `idempotency_key`)، لیست/جزئیات/PDF بلیت، hold، کیف‌پول و درخواست شارژ + آپلود فیش، کارکنان، KYC چندتصویری، گزارش، پشتیبانی.

### ۵.۵ فرم‌های حساس (نمونه)

**صدور گروهی بلیت**

- ورودی: سفر، صندلی‌ها، مشخصات مسافر، `idempotency_key` اجباری، پرداخت فقط کیف‌پول  
- ممنوع از سمت کلاینت: دستکاری تخفیف/مالیات/قیمت  
- سرور قیمت را از صندلی/سفر می‌گیرد و مالکیت آژانس را چک می‌کند

**شارژ کیف‌پول**

- مبلغ، روش پرداخت، تصویر فیش، اولویت  
- بعد از ثبت: Job اعلان  
- تأیید Admin: قفل ردیف → credit با مرجع یکتا `topup_credit:{id}`

**لغو سفر (Transport)**

- انتخاب سفر/تاریخ‌ها → لغو بلیت‌های فعال از مسیر رسمی `BookingService`

---

## ۶) بک‌اند — سرویس‌ها، کنترلرها، صف کار

### ۶.۱ سرویس‌های قلب سیستم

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

### ۶.۲ صف Laravel (database broker)

`QUEUE_CONNECTION=database` و `after_commit=true`  
یعنی Job فقط وقتی به صف می‌رود که تراکنش پول/فروش **واقعاً commit** شده باشد.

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

### ۶.۳ کانال‌های ورودی

| کانال | مسیر | کنترل |
|-------|------|--------|
| Admin | `/admin/*` | auth + نقش admin |
| Transport | `/transport/*` | auth + نقش + verification |
| Agency | `/agency/*`, `/dashboard` | auth + نقش + قفل KYC |
| ثبت‌نام | `/agency/register`, `/transport/register` | مهمان + محدودیت نرخ |
| ورود | `/login` … | مهمان + throttle |
| آپلود تصویر | `/api/upload-image` | auth + CSRF + throttle |
| ورود به‌جای کاربر | `/admin/impersonation` | فقط admin → فقط کاربر آژانس |

---

## ۷) دیتابیس — یکپارچگی بعد از FK

### ۷.۱ خلاصه

| متریک | مقدار |
|--------|--------|
| Engine | همه **InnoDB** |
| FK | **۸۶** → SET NULL ≈۴۵ · RESTRICT ≈۲۹ · CASCADE ≈۱۲ |
| رکورد یتیم روی FKها | **۰** (آخرین بررسی) |

### ۷.۲ قواعد انسانی قفل‌های رابطه

| نوع FK | یعنی چه؟ | مثال |
|--------|----------|------|
| **RESTRICT** | تا بچه هست، پدر را حذف نکن | نمی‌توان آژانسی که بلیت دارد را پاک کرد |
| **SET NULL** | اگر پدر رفت، ارجاع فرزند خالی شود | حذف کاربر → فیلد «تأییدکننده» در لاگ null می‌شود |
| **CASCADE** | با پدر، بچه‌های وابسته هم بروند | با حذف بلیت، مسافرهای همان بلیت پاک می‌شوند |

### ۷.۳ حذف سفر به‌صورت اصولی

ابزار `TripCascadeDeleter` ترتیب را رعایت می‌کند:

1. پاک کردن `scan_logs` وابسته به بلیت‌ها
2. آزاد کردن ارجاع تیکت پشتیبانی
3. حذف مانیفست‌ها / holdها
4. حذف بلیت‌ها (مسافر و رویداد با CASCADE)
5. حذف `trip_seats` و seats قدیمی
6. حذف خود سفر

**دیگر از خاموش‌کردن FK (**`FOREIGN_KEY_CHECKS=0`**) در حذف سفر استفاده نمی‌شود.**

### ۷.۴ گروه جداول

- هویت: users, roles, permissions, sessions  
- جغرافیا: provinces, cities  
- حمل: companies, routes, terminals, vehicles, drivers, trip_schedules, trips, trip_seats  
- فروش: bookings, booking_passengers, booking_events, booking_holds, manifests  
- پول: wallet_transactions, topup_requests, wallet_limits, settlement_runs, reconciliation_*  
- سیستم: operation_logs, audit_logs, jobs, support_tickets

عمداً بدون FK: فیلدهای polymorphic مثل `entity_id` و بعضی varcharها مثل `parent_transaction_id`.

---

## ۸) امنیت — چه چیزی به‌کار گرفته شده؟

### ۸.۱ دفاع‌های فعال (خوب است بدانید)

| لایه | چه می‌کند | مثال انسانی |
|------|-----------|-------------|
| Session login | ورود با کوکی امن نشست | مثل کارت پرسنلی برای ورود به اتاق |
| CSRF | فرم جعلی از سایت دیگر رد می‌شود | کسی از بیرون نمی‌تواند به نام شما شارژ را تأیید کند |
| Role middleware | پنل اشتباه قفل است | اپراتور آژانس وارد Admin نمی‌شود |
| Verification / KYC lock | تا تأیید Admin، عملیات محدود | مغازه تا مجوز نگیرد فروش کامل ندارد |
| Security headers | X-Frame-Options، nosniff، Referrer، HSTS در prod | صفحه داخل iframe دشمن جاسازی نشود |
| Login/Register throttle | محدودیت تلاش | جلوگیری از حدس رمز |
| Wallet lockForUpdate | قفل ردیف هنگام تغییر موجودی | دو نفر همزمان موجودی را خراب نکنند |
| Unique reference کیف‌پول | دوبار شارژ/کسر با یک کد مرجع نزن | کلیک دوبار = یک تراکنش |
| Idempotency بلیت | کلید یکتای ارسال فرم | قطع اینترنت وسط ثبت → تکرار بی‌خطر |
| Agency scope | confirm/cancel فقط بلیت خود آژانس | آژانس همسایه بلیت شما را لغو نکند |
| Queue after_commit | اعلان بعد از موفقیت واقعی پول | پیام «پرداخت شد» قبل از ثبت واقعی نیاید |
| آپلود محدود | mime/size + پیشوند مسیر حذف | فایل خطرناک یا مسیر دلخواه سخت‌تر می‌شود |
| Impersonation محدود | فقط به کاربران آژانس | Admin نمی‌تواند هر حسابی را بدزدد |
| FK دیتابیس | جلوگیری از داده یتیم/حذف خطرناک | لایه آخر دفاع یکپارچگی |

### ۸.۲ نقشه دفاع درخواست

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

### ۸.۳ ریسک‌های باز (صادقانه)

| شدت | موضوع | توضیح ساده |
|-----|--------|------------|
| بالا | ممکن است `hold_token` در نقشه صندلی دیده شود | توکن رزرو موقت مثل شماره قفل موقت است؛ نباید دست دیگران بیفتد |
| بالا | حذف فایل آپلود مالک دقیق ندارد | هر کاربر لاگین روی بعضی پوشه‌ها می‌تواند فایل پاک کند |
| بالا | middleware ریزدانه `permission` روی routeها وصل نیست | نقش پنل هست، ولی اجازه دکمه به دکمه کامل enforce نشده |
| متوسط | `super_admin` خیلی قدرتمند است | کلید اصلی همه اتاق‌ها |
| متوسط | مدارک KYC/فیش روی دیسک عمومی | اگر لینک لو برود قابل حدس است |
| متوسط | `APP_DEBUG` در local | در سرور واقعی باید خاموش باشد |
| پایین | CSP سخت نداریم | دفاع مرورگر در برابر XSS کمتر |

---

## ۹) گزارش سیستم و ردیابی عملیات

هدف: بفهمیم آیا «فروش ثبت شد ولی پول کم نشد» یا برعکس.

| جزء | مسیر |
|-----|------|
| جدول | `operation_logs` |
| سرویس | `OperationLogger` |
| صفحه Admin | `/admin/system-reports` |

وضعیت‌ها: شروع → موفق / شکست / لغو / ناقص  
عملیات نیمه‌تمام قدیمی خودکار به شکست نزدیک می‌شوند.

عملیات پوشش‌داده‌شده (نمونه): wallet credit/debit، topup، confirm/cancel بلیت، hold/claim صندلی، تسویه، تطبیق، صدور batch آژانس، لغو سفر.

---

## ۱۰) راه‌اندازی، تست دستی، ارجاع فایل‌ها

### حساب‌های تست (بعد از seed)

| پنل | ایمیل | رمز |
|-----|--------|-----|
| Admin | superadmin@example.com | password |
| Agency | agency@test.com | password |
| Transport | transport@test.com | password |

### تست سریع صدور بلیت

1. ورود آژانس
2. صدور بلیت → مثلاً کابل به هرات
3. تاریخ امروز یا روزهای آینده
4. صندلی + صدور (موجودی در دمو کافی است)

### دستورات حیاتی محیط واقعی

```bash
php artisan migrate
php artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default
php artisan schedule:work
```

### اسناد مرتبط

- این راهنما: `docs/PROJECT_GUIDE.md`  
- بررسی سلامت بعد از FK: `docs/FK_OPS_HEALTH_CHECK.md`  
- گزارش پوشش عملیات: `docs/SYSTEM_OPERATION_REPORT.md`  
- معماری پنل‌ها (قانون پروژه): `.cursor/rules/project-architecture.mdc`  
- شهرها و مسیرها: `docs/CITIES_AND_ROUTES.md`

### فایل‌های کد کلیدی

- روت: `routes/web.php`  
- پول: `app/Services/WalletService.php`, `TopupService.php`, `BookingService.php`  
- صندلی: `app/Services/SeatInventoryService.php`  
- حذف سفر امن: `app/Support/TripCascadeDeleter.php`  
- FK helper: `app/Support/ForeignKeyMigrator.php`  
- صف: `app/Jobs/*`, `config/queue.php`

---

## ۱۱) جمع‌بندی یک‌صفحه‌ای

1. سه پنل با مرز روشن: نظارت / حمل / فروش.
2. پول و صندلی **هم‌زمان و قطعی**؛ اعلان و PDF **بعداً در صف**.
3. دیتابیس InnoDB + FK واقعی؛ حذف‌ها گارد یا CascadeDeleter دارند.
4. امنیت چندلایه (ورود، CSRF، نقش، قفل تأیید، قفل ردیف کیف، یکتایی مرجع، FK).
5. گزارش سیستم برای پیدا کردن مغایرت عملیات.

*این سند برای معرفی پروژه نوشته شده و با وضعیت دیتابیس/کد در دسامبر ۲۰۲۶ هم‌تراز است.*
