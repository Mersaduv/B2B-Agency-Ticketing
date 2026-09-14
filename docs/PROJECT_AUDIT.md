# مستند کامل بررسی پروژه B2B Agency Ticketing

> آخرین بررسی و به‌روزرسانی پیاده‌سازی: ۲۷ اوت ۲۰۲۶  
> هدف: نقشه کامل سه پنل، وضعیت صفحات، شکاف‌ها، و برنامه فازبندی تکمیل.

---

## وضعیت پیاده‌سازی فازها

| فاز | وضعیت | انجام‌شده |
|-----|--------|-----------|
| ۰ پاکسازی | انجام شد | منو، route، CSRF بازیابی شد |
| ۱ هسته MVP | انجام شد | داشبوردها، صفحات مفقود |
| ۲ عملیات Transport | انجام شد | Schedules کامل، Planning زیرصفحات، تولید سفر scheduled |
| ۳ مالی/گزارش | انجام شد | گزارش آژانس/ترانسپورت، تسویه، تطبیق کیف، export CSV |
| ۴ پیشرفته | انجام شد (MVP) | holds، pricing پایه، inventory، پروفایل آژانس، تیکت پشتیبانی |

---

## یافته‌های لایه عمیق (جدید)

1. **CSRF در کل اپ حذف شده** (`bootstrap/app.php`) و دوباره در گروه‌های admin/transport/agency `withoutMiddleware` تکرار شده — ریسک امنیتی؛ باید در فاز امنیتی برگردد.
2. **نام route اشتباه:** `schedules.*` و `planning.*` بدون پیشوند `transport.` بودند در حالی که فرانت `transport.schedules.*` صدا می‌زد. اصلاح شد.
3. **Agency `GET /bookings/{id}` قبل از `/api/*`** APIها را shadow می‌کرد. اصلاح شد.
4. **Transport `PUT /staff/{staff}` قبل از `PUT /staff/verification`** آپدیت مدارک را می‌شکست. اصلاح شد.
5. **Agency `GET /staff/{staff}/edit` قبل از `/staff/permissions`** اگر `{staff}` برابر permissions می‌شد تداخل داشت؛ permissions جلو آمد.
6. **Redirect مرده:** `Route::redirect('/user-management', '/staff')` بعد از `GET /user-management` هرگز اجرا نمی‌شد. redirect حذف شد.
7. **Dashboard آژانس stats را می‌ساخت ولی در UI رندر نمی‌کرد.** الان کارت‌ها نمایش داده می‌شوند.
8. **Dashboard Transport داده‌های ساختگی liveTrips داشت و آمار صفر.** الان از DB می‌آید.
9. **Inventory از رابطه `seats` استفاده می‌کرد** در حالی که مدل عملیاتی `tripSeats` است.
10. **Routeهای debug** `/api/test-upload` و `/api/test-storage` در web.php عمومی هستند.
11. **Email verification** همیشه به `dashboard` آژانس می‌رود حتی برای admin/transport.
12. **Planning/Index** به زیرمسیرهایی لینک می‌دهد که صفحه React نداشتند → ComingSoon.
13. **تریپ ادمین** لینک `/admin/trips/{id}/analytics` اشتباه بود → `/admin/trips/analytics`.
14. **ترمینال بدون verification** قابل دسترسی بود → prefix اضافه شد.

---

## ۱. منطق اصلی کسب‌وکار (Core Domain)


پلتفرم B2B فروش بلیت اتوبوس با سه نقش:

```
[Transport Operator]          [Agency]                 [Admin / Super Admin]
 ایجاد ناوگان، مسیر، ترمینال    جستجو سفر              تأیید هویت / KYC
 زمان‌بندی و سفر (Trip)   →    انتخاب صندلی      →     نظارت سفرها/بلیت‌ها
 مانیفست و نقشه صندلی          صدور بلیت (Wallet)      تأیید شارژ کیف‌پول
 تأیید مدارک شرکت              کارکنان آژانس           مدیریت شهرها/نقش‌ها
```

### جریان اصلی (Happy Path)

1. **ثبت‌نام Transport** → ارسال مدارک → Admin تأیید verification  
2. Transport: ناوگان + مسیر + ترمینال + سفر/زمان‌بندی  
3. **ثبت‌نام Agency** → KYC → Admin تأیید  
4. Agency: شارژ کیف‌پول → Admin تأیید topup  
5. Agency: جستجو سفر → انتخاب صندلی → صدور بلیت (کسر از wallet)  
6. Transport: مانیفست / وضعیت سفر  
7. Admin: نظارت سراسری bookings / trips / manifests

### مرز مسئولیت‌ها

| دامنه | مالک عملیاتی | نظارت Admin |
|--------|-------------|-------------|
| ناوگان / راننده / ترمینال / مسیر CRUD | Transport | ندارد |
| سفر، seat-map، مانیفست | Transport | خواندن + تغییر وضعیت |
| صدور بلیت / wallet آژانس | Agency | لیست سراسری + تأیید topup |
| شهرها / استان‌ها | Admin | مرجع مشترک |
| نقش‌های سیستم / impersonation | Admin | — |

---

## ۲. پنل ادمین (`/admin`)

**Layout:** `AdminLayout.jsx`  
**Middleware:** `auth`, `role:admin,super_admin`, `log.activity`  
**کنترلرها:** ۱۳ عدد | **صفحات Inertia موجود:** ~۳۰

### ۲.۱ صفحات پیاده‌سازی‌شده و عملیات

| صفحه | مسیر | عملیات | وضعیت |
|------|------|--------|-------|
| Dashboard | `/admin` | فقط خوش‌آمد | Stub |
| Agencies Index/Show/Users | `/admin/agencies…` | لیست، ویرایش، approve/reject/suspend، KYC، حذف | کامل |
| KYC Review | `/admin/kyc-review` | approve/reject/under-review | کامل (همپوشانی با Show) |
| Transport Companies Index/Show/Users | `/admin/transport-companies…` | lifecycle + verification actions | کامل (بدون create) |
| Verification Review | `/admin/transport-companies/verification/review` | بررسی مدارک | صفحه هست؛ **route order خراب** |
| Users CRUD | `/admin/users…` | کامل | کامل |
| Roles Index/Create/Edit | `/admin/roles…` | CRUD + toggle + duplicate | Show صفحه ندارد |
| Audit Logs | `/admin/audit-logs…` | فقط خواندن | کامل |
| Impersonation | `/admin/impersonation` | ورود به عنوان آژانس | کامل |
| Wallet Topups/Transactions | `/admin/wallet…` | approve/reject/reverse | کامل |
| Trips Index/Show/Analytics | `/admin/trips…` | لیست، وضعیت، آنالیتیکس | جزئی (لینک analytics اشتباه) |
| Cities | `/admin/cities` | CRUD مودال | کامل |
| Bookings Index/Show | `/admin/bookings…` | فقط خواندن | جزئی (export/bulk/analytics بدون UI) |
| Manifests Index/Show | `/admin/manifests…` | خواندن | کامل |
| Approval Workflows Index | `/admin/approval-workflows` | لیست/toggle/حذف | Create/Edit/Show ندارد |

### ۲.۲ لینک‌های منو بدون Route (۴۰۴)

- `/admin/finance/settlements`, `/admin/finance/reconciliation`
- `/admin/routes`, `/admin/seat-maps`, `/admin/bulk-upload`
- `/admin/bookings/actions`, `/admin/scan-logs`
- `/admin/pricing/rules|discounts|surge|commissions`
- `/admin/operations/queue|settings|health|maintenance`
- `/admin/reports/sales|leaderboard|financial|exports`
- `/admin/support/tickets`, `/admin/support/legal`
- `/help`

### ۲.۳ صفحات/Route ناقص

- `Admin/Roles/Show.jsx` — مفقود
- `Admin/ApprovalWorkflows/{Create,Edit,Show}.jsx` — مفقود
- Route shadow: `verification/review` بعد از `{company}`
- Route shadow: `trips/api/stats`, `bookings/export/data`, `bookings/api/analytics`
- `BookingController::export` و `analytics` — stub
- Dashboard بدون آمار واقعی

---

## ۳. پنل تراسپورت (`/transport`)

**Layout:** `TransportOperatorLayout.jsx`  
**Middleware:** `auth`, `role:transport_admin,transport_manager`, `transport.verification`, `log.activity`

### ۳.۱ هسته عملیاتی (آماده / نزدیک به آماده)

| حوزه | صفحات | عملیات | وضعیت |
|------|--------|--------|-------|
| Register | `Register.jsx` | ثبت شرکت + کاربر | کامل |
| Verification | `Verification.jsx` | آپلود مدارک | کامل |
| Fleet Vehicles | Vehicles/Create/Edit | CRUD | کامل (Show صفحه ندارد) |
| Fleet Drivers | Drivers/Create/Edit | CRUD | کامل |
| Routes | Index/Create/Edit/Show | CRUD | کامل |
| Terminals | Index/Create/Edit | CRUD (بدون Show) | کامل |
| Trips | Upcoming/Cancelled/Cancel/Create/Edit/Status/Manifest/SeatMap | lifecycle کامل | کامل (Show مفقود) |
| Staff | Index/Create/Edit | CRUD + status | کامل |
| Schedules | فقط Index | toggle/delete | جزئی |
| Planning | فقط Index | داشبورد سبک | جزئی |
| Dashboard | Dashboard | آمار صفر | Stub |

### ۳.۲ Route هست اما صفحه React ندارد (خطای Inertia)

Inventory, Pricing, Integration, Operations, Finance, Reports, Compliance, Settings, CompanyProfile, UsersRoles, Maintenance, ShowVehicle, Trips/Show, Schedules Create/Edit/Show, Planning زیر‌صفحات، Routes/Schedule، Routes/Planning

### ۳.۳ لینک منو بدون Route (۴۰۴ واقعی)

- `/transport/fleet/vehicle-profile`
- `/transport/fleet/assign-driver`
- `/transport/schedule` (درست: `/transport/schedules`)
- `/transport/routes/recurring`
- `/transport/routes/bulk-upload`
- `/transport/trips/seat-map` و `/transport/trips/manifest` (نیاز به `{trip}`)

### ۳.۴ کد مرده / تکراری

- `ScheduleController` + صفحات `Schedule/*` — در routes وصل نیست
- `Schedules/*` — مسیر واقعی است (فقط Index)
- `Transport/BookingController` خالی و بلااستفاده
- `Manifest.jsx` و `ManifestSimple.jsx` — دو نسخه مانیفست

### ۳.۵ باگ منطقی

- `CheckTransportVerification` پیشوند `transport/terminals` را exempt/block نکرده → ترمینال بدون تأیید قابل دسترسی است
- ترتیب route: `/routes/{route}` قبل از `analytics|schedule|planning`

---

## ۴. پنل آژانس (`/agency` + `/dashboard`)

**Layout:** `AgencyLayout.jsx`  
**Middleware:** `auth`, `role:agency_manager,agency_agent,agency_counter`, `agency.verification`, `log.activity`

### ۴.۱ صفحات پیاده‌سازی‌شده

| حوزه | مسیر | عملیات | وضعیت |
|------|------|--------|-------|
| Dashboard واقعی | `/dashboard` | آمار بلیت/کارکنان | جزئی (بخشی hardcode) |
| Dashboard آژانس | `/agency/` | خوش‌آمد | Stub تکراری |
| Bookings Index/Create/Show | `/agency/bookings…` | لیست، wizard، confirm/cancel، PDF | کامل عملیاتی |
| Bookings Search | `/agency/bookings/search` | جستجو → create | کامل ولی **خارج منو** |
| Seat hold/release | API | موجود | UI استفاده نمی‌کند |
| Wallet | `/agency/wallet…` | موجودی، تراکنش، topup | کامل |
| Staff + Permissions | `/agency/staff…` | CRUD + نقش | کامل |
| Users | `/agency/users…` | CRUD | کامل ولی **خارج منو** |
| UserManagement | `/agency/user-management` | تجمیع | احتمالاً orphan |
| KYC | `/agency/kyc` | ارسال/به‌روزرسانی | کامل |
| Register | `/agency/register` | ثبت‌نام | کامل |

### ۴.۲ لینک منو ۴۰۴

- `/agency/bookings/holds`
- `/agency/trips`, `/agency/trips/search|saved|notifications`
- `/agency/profile`, `…/company|contacts|printer|documents` (به‌جز kyc)
- `/agency/reports`, `/agency/support`, `/agency/settings`
- `/help`

### ۴.۳ نکات مهم UX

- جستجو در `Create.jsx` embed شده؛ صفحه `Search.jsx` یتیم است
- Hold صندلی در بک‌اند هست، در فرانت کامنت/غیرفعال
- صدور فقط از `/batch`؛ `store` تکی توسط UI فعلی استفاده نمی‌شود

---

## ۵. تحلیل ساختاری

### ۵.۱ صفحات اضافه / غیر اصولی

| مورد | چرا غیر اصولی |
|------|----------------|
| منوهای بزرگ Pricing/Reports/Ops در هر سه پنل بدون بک‌اند | تبلیغ فیچر ساخته‌نشده → UX شکسته |
| Admin `/admin/routes`, seat-maps, bulk-upload | دامنه Transport است؛ Admin نباید CRUD عملیاتی داشته باشد |
| Agency منوی «جستجو و مسیرها» جدا از bookings | دامنه اشتباه؛ جستجو بخشی از صدور بلیت است |
| Approval Workflows بدون UI کامل و بدون اتصال به جریان واقعی | فیچر نیمه‌کاره بدون مصرف‌کننده |
| دو سیستم Schedule (`Schedule` vs `Schedules`) | سردرگمی معماری |
| دو Dashboard آژانس (`/dashboard` و `/agency/`) | مسیر ورود گیج‌کننده |
| Agency Users + Staff + UserManagement | سه سطح مدیریت کاربر هم‌پوشان |
| `BusRoute.jsx` عمومی + صفحات backup (`*.backup`) | نویز در codebase |

### ۵.۲ صفحات / قابلیت‌های تکراری

| تکرار | پنل‌ها | توصیه |
|-------|--------|-------|
| KYC آژانس (Show + KycReview + AgencyManagement KYC APIs) | Admin | یک جریان واحد |
| Verification شرکت (Show + VerificationReview) | Admin | یک صفحه صف بررسی |
| مانیفست | Admin + Transport | نگه داشتن هر دو با scope متفاوت — درست است |
| مدیریت کاربر/کارکنان | هر سه پنل | Admin سراسری؛ بقیه tenant — درست با scope |
| Wallet topup | Agency درخواست / Admin تأیید | درست — workflow دو طرفه |
| Search بلیت | Search.jsx + Create.jsx | یکی را نگه دارید |
| Manifest vs ManifestSimple | Transport | یکی را canonical کنید |
| Schedule vs Schedules | Transport | یکی |

### ۵.۳ صفحات ۴۰۴ (خلاصه شمارشی)

| پنل | لینک منو بدون route | Route با صفحه مفقود |
|-----|---------------------|---------------------|
| Admin | ~۲۰ | ۴ (Roles/Show + ApprovalWorkflows×۳) |
| Transport | ~۷ | ~۳۰+ (کل منوهای stub) |
| Agency | ~۱۲ | ۰ (مسیرهای منو اصلاً route ندارند) |

### ۵.۴ صفحات نیازمند تکمیل (اولویت‌دار)

#### P0 — مسدودکننده جریان اصلی / باگ
1. اصلاح ترتیب routeهای Admin (verification review، bookings export، trips stats)
2. اصلاح ترتیب routeهای Transport (`routes/analytics` و مشابه)
3. Dashboardهای واقعی با آمار (هر سه پنل)
4. فعال‌سازی یا حذف hold صندلی در Agency Create
5. افزودن `terminals` به middleware verification Transport
6. اتصال منوی Agency به مسیرهای واقعی (`/agency/bookings/search` یا حذف منوی trips)

#### P1 — هسته محصول ناقص
1. Transport: `Trips/Show`, `Fleet/ShowVehicle`, `Fleet/Maintenance`
2. Transport: Schedules Create/Edit کامل + تولید سفر
3. Transport: Company Profile + Users/Roles واقعی
4. Admin: Roles/Show؛ تکمیل یا حذف Approval Workflows
5. Admin: UI برای export/bulk booking
6. Agency: صفحه holds یا حذف لینک؛ پروفایل شرکت حداقلی

#### P2 — ارزش تجاری بعدی
1. گزارش‌های فروش/اشغال (Admin + Transport + Agency)
2. تسویه / payout / invoices (Transport Finance + Admin settlements)
3. قیمت‌گذاری پویا و تخفیف (Transport)
4. پشتیبانی تیکت (Admin)
5. Seat availability / blocked seats / hold rules (Transport Inventory)

#### P3 — بعداً / احتمالاً حذف از منو
- Integration API keys، mobile-app، scan-logs، surge pricing، queue/health
- Leaderboard، legal docs، recurring routes، bulk-upload

---

## ۶. فازبندی تکمیل پروژه

### فاز ۰ — پاکسازی و پایداری (۱–۲ هفته)
**هدف:** منو با واقعیت هم‌خوان شود؛ ۴۰۴ها قطع شوند؛ باگ route درست شود.

- [ ] حذف یا مخفی‌سازی آیتم‌های منوی بدون بک‌اند در هر سه Layout
- [ ] اصلاح ترتیب route (Admin verification، Admin bookings/trips API، Transport routes static)
- [ ] حذف/آرشیو کد مرده: ScheduleController، backup files، BookingController خالی Transport
- [ ] یکسان‌سازی مسیر داشبورد آژانس
- [ ] مستندسازی مرز مسئولیت سه پنل در README پروژه

**خروجی:** هیچ لینک منویی به ۴۰۴ نرود.

### فاز ۱ — تکمیل هسته فروش بلیت (MVP واقعی)
**هدف:** از ثبت‌نام تا چاپ بلیت بدون بن‌بست.

1. Transport verification ↔ Admin review (قابل دسترسی)
2. Fleet + Routes + Terminals + Trip create/edit/cancel + SeatMap + Manifest
3. Agency KYC ↔ Admin approve
4. Wallet topup ↔ Admin approve
5. Agency search → seats → batch book → PDF/print → cancel/confirm
6. Admin oversight: bookings/trips/manifests/cities
7. داشبوردهای حداقلی با KPI واقعی

**معیار Done:** یک سناریو end-to-end روی دیتای seed بدون خطای UI.

### فاز ۲ — عملیات روزانه Transport
- Schedules کامل (ایجاد، ویرایش، تولید خودکار Trip)
- Maintenance وسایل
- Trip Show جزئیات
- Planning مفید (ظرفیت/درآمد ساده)
- Company profile قابل ویرایش

### فاز ۳ — مالی و گزارش
- گزارش فروش آژانس / شرکت / سراسری
- تسویه با Transport (payout/invoice)
- Export bookings واقعی (Admin)
- Occupancy / revenue reports Transport
- Reconciliation کیف‌پول

### فاز ۴ — پیشرفته (اختیاری)
- Hold موقت صندلی + صفحه holds
- Dynamic pricing / discounts / commission rules
- Inventory hold-rules / blocked seats
- Support tickets
- Approval workflows واقعی متصل به رویدادها
- API integration / channels

---

## ۷. نقشه اولویت صفحات برای تکمیل

| اولویت | صفحه / فیچر | پنل |
|--------|-------------|-----|
| P0 | اصلاح routes شکسته | Admin/Transport |
| P0 | پاکسازی منوهای ۴۰۴ | هر سه |
| P0 | Dashboard با آمار | هر سه |
| P0 | Hold seats یا حذف | Agency |
| P1 | Trips/Show, Maintenance, ShowVehicle | Transport |
| P1 | Schedules Create/Edit | Transport |
| P1 | Company Profile / UsersRoles | Transport |
| P1 | Roles/Show یا حذف route | Admin |
| P1 | ApprovalWorkflows کامل یا حذف | Admin |
| P1 | Booking export UI | Admin |
| P1 | Agency company profile مینیمال | Agency |
| P2 | Reports (sales/occupancy) | هر سه |
| P2 | Finance payouts/settlements | Admin+Transport |
| P2 | Pricing modules | Transport |
| P3 | Integration/Ops/Compliance extras | Transport/Admin |

---

## ۸. فایل‌های کلیدی مرجع

| موضوع | مسیر |
|--------|------|
| Routes | `routes/web.php` |
| Admin layout/menu | `resources/js/Layouts/AdminLayout.jsx` |
| Transport layout/menu | `resources/js/Layouts/TransportOperatorLayout.jsx` |
| Agency layout/menu | `resources/js/Layouts/AgencyLayout.jsx` |
| شهرها/مسیرها | `docs/CITIES_AND_ROUTES.md` |
| Booking Agency | `app/Http/Controllers/Agency/BookingController.php` |
| Trip Transport | `app/Http/Controllers/Transport/TripController.php` |

---

## ۹. حساب‌های تست (از README محلی)

| پنل | ایمیل | رمز |
|-----|--------|-----|
| Admin | superadmin@example.com | password |
| Agency | agency@test.com | password |
| Transport | transport@test.com | password |
