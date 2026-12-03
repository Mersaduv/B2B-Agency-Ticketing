# Complete Project Guide — B2B Bus Ticketing Platform

> **The only official project documentation.** Persian version: [`PROJECT_GUIDE.md`](PROJECT_GUIDE.md)  
> Aligned with live status: **3 December 2026**  
> Audience: product managers, support, developers, and anyone who needs to understand how the system works.

---

## 0) Table of contents

| If you want to… | Section |
|-----------------|---------|
| Understand what the system is | 1 |
| See the technology stack | 2 |
| Three panels and ownership boundaries | 3 |
| Sales flow with a money example | 4 |
| Layered architecture and diagrams | 5 |
| Frontend and forms | 6 |
| Backend, services, controllers, queues | 7 |
| Cities, routes, and data sync | 8 |
| Database and foreign keys | 9 |
| Post-FK operational health | 10 |
| Security | 11 |
| System reports and operation tracing | 12 |
| Phase / MVP status | 13 |
| Setup and test accounts | 14 |
| Key code files | 15 |
| One-page summary | 16 |

Hard jargon is intentionally simplified where helpful.

---

## 1) Plain introduction — what is this system?

### Human example

Imagine a **central bus ticket sales station** with three separate rooms:

| Room | System panel | Day-to-day work |
|------|--------------|-----------------|
| Oversight room | **Admin** (`/admin`) | Approve companies and agencies, approve wallet top-ups, cities, roles, reports |
| Carrier room | **Transport** (`/transport`) | Buses, drivers, routes, terminals, trips, seat maps, manifests |
| Agency sales room | **Agency** (`/agency`) | Search trips, pick seats, issue tickets from wallet, staff, KYC |

All rooms share one **software headquarters** (Laravel) and one **data warehouse** (MySQL).

### One-line technical summary

A **B2B bus ticketing platform** on **Laravel 12 + Inertia/React (RTL)** with three separate panels, agency wallets, background queues for notifications/PDF, and an **InnoDB database with 86 foreign keys**.

### Current snapshot (approx. December 2026)

| Item | Value |
|------|--------|
| Database tables | 47 · all InnoDB |
| Real foreign keys | 86 (no orphan rows on those FKs) |
| React (Inertia) pages | ~148 |
| Controllers | ~66 |
| Operational services | ~15 |
| Queue jobs | 9 |
| Demo bookings | 326 |
| trip_seats rows | ~16,303 |
| Wallet transactions | ~341 |

---

## 2) Technology stack

### 2.1 Backend

| Piece | Version / tool | Role |
|-------|----------------|------|
| Language | PHP **^8.2** | Server runtime |
| Framework | **Laravel 12** | Routing, Eloquent, queues, scheduling, auth |
| SPA bridge | **Inertia Laravel ^2** | Controllers → React pages without a separate UI API |
| Auth API | Laravel Sanctum ^4 | Token/session API when needed |
| Ticket PDF | mPDF ^8 | Generate ticket files |
| Images | Intervention Image ^3 | Upload processing |
| Spreadsheets | PhpSpreadsheet | Reports/exports |
| Named JS routes | Ziggy ^2 | Laravel route names in the frontend |
| Tests | PHPUnit ^11 | Unit/feature tests |
| Dev tooling | Breeze, Pint, Sail, Pail | Auth scaffold, formatting, optional Docker |

### 2.2 Frontend

| Piece | Version / tool | Role |
|-------|----------------|------|
| UI runtime | **React 18** + React DOM | Panel pages |
| Inertia client | **@inertiajs/react ^2** | Navigation and server props |
| Bundler | **Vite 7** + laravel-vite-plugin | build/dev |
| Styling | **Tailwind CSS 3** + forms plugin | RTL UI |
| Icons | lucide-react, react-icons | Icons |
| Maps | Leaflet + react-leaflet | Geographic views when needed |
| Dates | react-multi-date-picker | Date picking (Jalali in operational UX) |
| Print | react-to-print | Browser printing |
| Charts | recharts | Dashboards/reports |
| HTTP | axios | Helper requests + CSRF |

### 2.3 Data and runtime infrastructure

| Piece | Project choice |
|-------|----------------|
| Database | **MySQL / MariaDB · InnoDB** (47 tables, 86 FKs) |
| Queue | `QUEUE_CONNECTION=database` + `after_commit=true` |
| Session | DB/file per `.env`; production recommendation `SESSION_ENCRYPT=true` |
| Scheduler | `php artisan schedule:work` (expired holds, pending bookings, daily trips, …) |
| UI locale | Persian / RTL |

### 2.4 Important folder layout

```
app/Http/Controllers/{Admin,Agency,Transport}/
app/Services/          ← domain logic (Wallet, Booking, Seat, …)
app/Jobs/              ← background work
app/Support/           ← TripCascadeDeleter, ForeignKeyMigrator, CityDisplay, …
app/Models/
resources/js/Pages/{Admin,Agency,Transport}/
resources/js/Layouts/
routes/web.php
database/migrations/
database/seeders/
database/data/afghanistan_cities.php
docs/PROJECT_GUIDE.md  ← official docs (and this English twin)
```

---

## 3) Three panels — ownership boundaries (critical)

**Golden rule:** Admin must **not** own fleet/route/terminal CRUD. Those belong to Transport. Admin owns **approval, oversight, reference cities, roles, money**.

```mermaid
flowchart LR
  subgraph AdminPanel[Admin oversight]
    A1[KYC / verification approval]
    A2[Wallet top-up approval]
    A3[Cities and roles]
    A4[System and finance reports]
  end

  subgraph TransportPanel[Transport carrier]
    T1[Fleet and drivers]
    T2[Routes and terminals]
    T3[Trips and seats]
    T4[Manifests and trip cancel]
  end

  subgraph AgencyPanel[Agency sales]
    G1[Trip search]
    G2[Ticket issuance]
    G3[Wallet]
    G4[Staff and KYC]
  end

  TransportPanel -->|Sellable trips| AgencyPanel
  AgencyPanel -->|Top-up request| AdminPanel
  TransportPanel -->|Company docs| AdminPanel
  AgencyPanel -->|Agency docs| AdminPanel
  AdminPanel -->|Approve| TransportPanel
  AdminPanel -->|Approve + credit| AgencyPanel
```

### User roles (RBAC)

| Panel | Common roles |
|-------|----------------|
| Admin | `admin`, `super_admin` |
| Transport | `transport_admin`, `transport_manager` |
| Agency | `agency_manager`, `agency_agent`, `agency_counter` |

**Human example:** like room keys — each role opens only its doors. The `role` middleware blocks the wrong panel. `super_admin` opens **Admin only** (not Agency/Transport).

### Core business flow (MVP)

1. Transport register → verification docs → Admin approve
2. Transport: fleet + routes + terminals + trips
3. Agency register → KYC → Admin approve
4. Agency wallet top-up → Admin approve
5. Agency: search → seats → batch book → PDF
6. Transport: manifest / trip status
7. Admin: oversight / settlement / system reports

---

## 4) Business flow from zero to ticket (with money example)

### 4.1 Happy path

```mermaid
sequenceDiagram
  participant C as Carrier
  participant AD as Admin
  participant AG as Agency
  participant W as Wallet
  participant T as Trip/seats

  C->>AD: Register + documents
  AD->>C: Approve verification
  C->>T: Create route, terminal, trip, seats
  AG->>AD: Register + KYC
  AD->>AG: Approve agency
  AG->>AD: Top-up request e.g. 10,000
  AD->>W: Approve → credit with unique reference
  AG->>T: Search → hold seats
  AG->>W: Issue tickets → debit
  C->>C: Manifest / trip status
  AD->>AD: Settlement and reports
```

### 4.2 Numeric example

1. Agency “Aria” wallet balance is **0**.
2. Requests a top-up of **5,000** → Admin approves.
3. System inserts a `wallet_transactions` **credit** with a reference like `topup_credit:17`. Balance = 5,000.
4. Agency books 2 seats Kabul→Herat at 1,200 each.
5. On confirm, **debit** runs; balance ≈ 2,600.
6. If a ticket is cancelled, money is returned (reverse/refund via service rules).

### 4.3 What is synchronous vs later?

| Work                               | When                                | Why                           |
| ---------------------------------- | ----------------------------------- | ----------------------------- |
| Wallet credit/debit                | **Immediate inside DB transaction** | Money must not be deferred    |
| Seat hold/claim                    | **Immediate**                       | Prevent double-selling a seat |
| Booking confirm/cancel (financial) | **Immediate**                       | Sales integrity               |
| SMS/email notifications            | **Background queue**                | Keep the user unblocked       |
| Ticket PDF generation              | `pdf` **queue**                     | Heavy work                    |
| Expired hold release               | **Every minute on** `inventory`     | Periodic cleanup              |

**Human example:** wallet debit is like paying at the counter with a card — final immediately. Printing and SMS can go to the back office.

### 4.4 Frontend ↔ backend (key money paths)

1. Agency: hold seat → `SeatInventoryService` → create booking (`BookingController@store/storeBatch`) → confirm (`BookingService@confirmBooking` + `WalletService@debit`)
2. Agency: top-up request → `TopupService@create` → Admin approve → `WalletService@credit`
3. Agency/Transport: cancel booking → `BookingService@cancelBooking` (+ refund)
4. Transport: cancel trip → `TripController@cancel` (+ cancel active bookings via official path)
5. Admin: settlement → `SettlementService` · reconciliation → `ReconciliationService`

These paths are traceable in system reports via `correlation_id`.

---

## 5) Layered architecture

### 5.1 System overview (no public /bus sales channel)

```mermaid
flowchart TB
  subgraph Clients[RTL browser users]
    A[Admin]
    G[Agency]
    T[Transport]
  end

  subgraph Edge[Edge layer]
    R[web.php routes]
    MW[Middleware:<br/>auth · role · verification · CSRF · security headers]
  end

  subgraph App[Laravel 12 application]
    CTRL[Controllers]
    SVC[Domain services]
    JOB[Background jobs]
  end

  subgraph Data[MySQL InnoDB]
    DB[(47 tables · 86 FKs)]
    Q[(jobs / failed_jobs)]
    SESS[(sessions / cache)]
  end

  A --> R
  G --> R
  T --> R
  R --> MW
  MW --> CTRL
  CTRL --> SVC
  SVC --> DB
  SVC -->|after successful commit| JOB
  JOB --> Q
  JOB --> SVC
  MW --> SESS
```

### 5.2 HTTP request layers

```mermaid
flowchart LR
  REQ[Browser request] --> CSRF{CSRF token?}
  CSRF -->|no| DENY[Reject]
  CSRF -->|yes| AUTH{Logged-in session?}
  AUTH -->|no| LOGIN[Login page]
  AUTH -->|yes| ROLE{Correct role?}
  ROLE -->|no| FORBID[403]
  ROLE -->|yes| VER{Agency/company verified?}
  VER -->|no| LOCK[Panel lock]
  VER -->|yes| VAL[Form validation]
  VAL --> SVC2[Service + DB transaction]
  SVC2 --> OK[Success response]
  SVC2 --> QUEUE[Queue side-effects]
```

### 5.3 Domain data layers

```mermaid
flowchart TB
  subgraph L0[Layer 0 — identity]
    U[users]
    R[roles / permissions]
  end

  subgraph L1[Layer 1 — shared reference]
    P[provinces / cities]
  end

  subgraph L2[Layer 2 — business actors]
    CO[companies]
    AG[agencies]
  end

  subgraph L3[Layer 3 — transport assets]
    RT[routes]
    TM[terminals]
    VH[vehicles / drivers]
    SCH[trip_schedules]
  end

  subgraph L4[Layer 4 — sellable inventory]
    TR[trips]
    TS[trip_seats]
  end

  subgraph L5[Layer 5 — sales and money]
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

### 5.4 Money and ticket cycle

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
  BOOKINGS }o--o| WALLET_TRANSACTIONS : paid_via
  BOOKINGS }o--o| SETTLEMENT_RUNS : settled_in
```

---

## 6) Frontend — pages, forms, UX

### 6.1 Overall pattern

- **Inertia + React 18 + Vite + Tailwind**
- Separate layouts: `AdminLayout` / `TransportLayout` / `AgencyLayout`
- RTL and Jalali dates in operational forms
- Sensitive posts via `csrfFetch` / XSRF headers
- Dev rule: before a menu link, ship **route + controller + Inertia page** together; no empty links

### 6.2 Admin panel

Dashboard, agencies (approve/reject/suspend/KYC), transport companies + verification, users, roles, activity logs, **system reports**, limited agency impersonation, wallet/top-up, approval workflows, trips/bookings/manifests (mostly read-only), cities, finance settlement/reconciliation, support.

**Sample controllers:** Dashboard, AgencyManagement, User, Role, WalletManagement, ApprovalWorkflow, Finance, Booking, Trip, City, Manifest, TransportCompany, AuditLog, SystemReport, Impersonation, Report, SupportTicket.

### 6.3 Transport panel

Registration and documents, fleet (buses/drivers/maintenance), routes and stops, terminals, schedules, trips (create/edit/seat map/manifest/cancel), inventory, base pricing/commission, staff, reports, planning, support.

**Sample controllers:** Dashboard, Trip, TripSchedule, Schedule, Fleet, Route, Terminal, Inventory, Booking, Finance, Staff, Verification, Operations, Planning, Pricing, Report, Settings, Support, TransportRegistration.

### 6.4 Agency panel

Dashboard, **ticket wizard** (search → seats → passengers → submit with `idempotency_key`), booking list/show/PDF, holds, wallet + top-up with receipt upload, staff, multi-image KYC, reports, support.

**Sample controllers:** Dashboard, Booking, Hold, Wallet, Staff, UserManagement, Kyc, Report, Support, Profile, AgencyRegistration.

### 6.5 Sensitive forms

**Batch ticket issuance**

- Inputs: trip, seats, passengers, required `idempotency_key`, wallet-only payment  
- Client must not invent discount/tax/price  
- Server prices from seat/trip and checks agency ownership

**Wallet top-up**

- Amount, payment method, receipt image, priority  
- After create: notification job  
- Admin approve: row lock → credit with unique reference `topup_credit:{id}`

**Trip cancel (Transport)**

- Select trip/dates → cancel active bookings through official `BookingService`

---

## 7) Backend — services, queues, entry channels

### 7.1 Core services

| Service | Plain job | Technical notes |
|---------|-----------|-----------------|
| `WalletService` | Agency money ledger | credit/debit/reverse + `lockForUpdate` + unique `(agency_id,reference)` |
| `TopupService` | Request and approve top-ups | create/approve/reject + queued notify |
| `BookingService` | Confirm and cancel tickets | financial confirm/cancel sync |
| `SeatInventoryService` | Hold and claim seats | hold/claim/release/expire |
| `SettlementService` | Close carrier settlement periods | close/approve/markPaid |
| `ReconciliationService` | Resolve ledger mismatches | rebuild/adjust/writeOff |
| `ScheduleService` | Generate trips from schedules | + safe temporary cleanup |
| `TicketPdfService` | Ticket files | via pdf job |
| `NotificationService` | Email/notify | via notifications job |
| `OperationLogger` | Operation trace book | Admin system reports |
| `TripCascadeDeleter` | Delete trips without breaking FKs | dependency order |

Helper services without direct money effect (not required in operational logging): SecurityService, FraudDetectionService, ManifestFormatter, LicenseNumberGenerator, and similar.

### 7.2 Laravel queue (database broker)

`QUEUE_CONNECTION=database` and `after_commit=true`  
Jobs enqueue only after money/sales transactions **actually commit**. The financial core stays intentionally **synchronous**.

| Job | Queue | Trigger |
|-----|-------|---------|
| ProcessBookingConfirmedJob | notifications | after confirm |
| CacheTicketPdfJob | pdf | from confirm |
| ProcessBookingCancelledJob | notifications | after cancel |
| SendTopupNotificationJob | notifications | create/approve/reject |
| ReleaseExpiredHoldsJob | inventory | every minute |
| ExpirePendingBookingsJob | inventory | every minute |
| MarkStaleOperationLogsJob | ops | every 5 minutes |
| GenerateTripsJob | ops | daily |

```bash
php artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default
php artisan schedule:work
```

### 7.3 Entry channels

| Channel | Path | Control |
|---------|------|---------|
| Admin | `/admin/*` | auth + admin role |
| Transport | `/transport/*` | auth + role + verification |
| Agency | `/agency/*`, `/dashboard` | auth + role + KYC lock |
| Registration | `/agency/register`, `/transport/register` | guest + rate limit |
| Login | `/login` … | guest + throttle |
| Image upload | `/api/upload-image` | auth + CSRF + throttle |
| Cities | `/api/cities`, `/api/cities/search` | list/search active |
| Impersonation | `/admin/impersonation` | admin only → agency users only |

---

## 8) Cities, routes, and data sync

Routes use **city IDs (**`city_id`**)**, not raw city name strings.

```
provinces
    └── cities ← province_id + province (legacy string)
            └── routes.origin_city_id / routes.destination_city_id
```

### 8.1 Data sources

| File | Role |
|------|------|
| `database/data/afghanistan_cities.php` | Primary Afghanistan city list |
| `database/seeders/ProvinceSeeder.php` | 34 provinces — `updateOrCreate` on `code` |
| `database/seeders/CitySeeder.php` | Cities — `updateOrCreate` on `code` |
| `database/seeders/TransportFleetSeeder.php` | Demo fleet/routes for `transport@test.com` |

### 8.2 Important fields

**cities:** `id`, `code` (sync key e.g. `KBL`), `name`, `name_en`, `province_id`, `province` (legacy), coordinates, `is_active`

**routes:** `origin_city_id`, `destination_city_id`, `company_id`, `distance_km`, `estimated_duration_min`

### 8.3 City display labels

`App\Support\CityDisplay`:

- If `name === province` (provincial capital) → city name only (e.g. “Herat”)  
- Else → “City (Province)” (e.g. “Ghurian (Herat)”)

Frontend: `resources/js/Components/CityAutocomplete.jsx` — submitted values are always `origin_city_id` / `destination_city_id`.

### 8.4 Adding a new city

1. Add a record in `database/data/afghanistan_cities.php`
2. `php artisan db:seed --class=CitySeeder --force`
3. City appears in autocomplete (no frontend rebuild required)

### 8.5 Suggested geography/fleet seeds

```bash
php artisan db:seed --class=ProvinceSeeder --force
php artisan db:seed --class=CitySeeder --force
php artisan db:seed --class=TransportFleetSeeder --force
```

`TransportFleetSeeder` (depends on `transport@test.com`): about 5 drivers, 4 buses, 8 routes with `city_id`.

---

## 9) Database — integrity and foreign keys

### 9.1 Summary

| Metric | Value |
|--------|--------|
| Engine | all **InnoDB** |
| FKs | **86** → SET NULL ≈45 · RESTRICT ≈29 · CASCADE ≈12 |
| Orphan rows on those FKs | **0** (last check) |

### 9.2 Human rules for relationship locks

| FK type | Meaning | Example |
|---------|---------|---------|
| **RESTRICT** | Do not delete parent while children exist | Cannot delete an agency that has bookings |
| **SET NULL** | If parent goes away, child reference becomes null | Delete user → approver field becomes null |
| **CASCADE** | Delete dependent children with the parent | Delete booking → its passengers go too |

### 9.3 Principled trip deletion

`TripCascadeDeleter` respects order:

1. Clear booking-related `scan_logs`
2. Free support-ticket references
3. Delete manifests / holds
4. Delete bookings (passengers/events via CASCADE)
5. Delete `trip_seats` and legacy seats
6. Delete the trip itself

**Trip deletion no longer disables FKs with** `FOREIGN_KEY_CHECKS=0`**.**

Model note: `Booking::seat()` still points at legacy `seats`; the real FK is on `trip_seats` — operational code should use `tripSeat()`.

### 9.4 Table groups

- Identity: users, roles, permissions, sessions  
- Geography: provinces, cities  
- Transport: companies, routes, terminals, vehicles, drivers, trip_schedules, trips, trip_seats  
- Sales: bookings, booking_passengers, booking_events, booking_holds, manifests  
- Money: wallet_transactions, topup_requests, wallet_limits, settlement_runs, reconciliation_*  
- System: operation_logs, audit_logs, jobs, support_tickets

Intentionally without FKs: polymorphic fields like `entity_id` and some varchars like `parent_transaction_id`.

---

## 10) Operational health after FKs

Latest live probe (all rolled back): `healthy: true`.

Sales / wallet / booking cancel / seat hold / top-up / trip delete are **FK-safe**. Dangerous deletes are either guarded or use `TripCascadeDeleter`.

| Test | Expected | Sample result |
|------|----------|---------------|
| TripCascadeDeleter with/without bookings | OK | OK |
| Wallet credit/debit | OK | OK |
| Seat hold/release | OK | OK |
| Booking cancel | OK | OK |
| Topup create | OK | OK |
| Valid booking insert + delete | OK | OK |
| Orphan seat insert | FK_BLOCKED | FK_BLOCKED |
| Delete route in use | FK_BLOCKED | FK_BLOCKED |

Important fixes in this period:

1. `TripCascadeDeleter` and removal of `FOREIGN_KEY_CHECKS=0` from `TripController::destroy`
2. Trip cleanup commands + `ScheduleService::cleanupTemporaryTrips` → CascadeDeleter
3. Guard against lowering `total_seats` when any booking exists
4. Guard/catch on Staff/Profile/User/Agency/Route/Vehicle deletes for RESTRICT
5. `afterCommit` jobs compatible with Laravel 12

---

## 11) Security — what is in place?

### 11.1 Active defenses

| Layer | What it does | Human example |
|-------|--------------|---------------|
| Session login | Secure session cookie login | Staff badge to enter a room |
| CSRF | Cross-site forged forms rejected | Outsiders cannot approve your top-up |
| Role middleware | Wrong panel locked | Agency operator cannot enter Admin |
| Verification / KYC lock | Limited ops until Admin approval | Shop cannot fully sell without a license |
| Security headers + CSP | XFO, nosniff, Referrer, HSTS, CSP | Hostile iframes/scripts harder |
| Permissions on sensitive routes | wallet / booking / KYC / impersonation | Cashier may not cancel tickets |
| hold_token only for owner | `SeatMapPresenter` | Another agency cannot see your hold token |
| super_admin Admin-only | No Agency/Transport bypass | Master key only for oversight room |
| Login/Register throttle | Attempt limits | Password guessing harder |
| Wallet lockForUpdate | Row lock on balance changes | Two people cannot corrupt balance together |
| Unique wallet reference | Same reference cannot credit/debit twice | Double-click = one transaction |
| Booking idempotency | Unique form submit key | Mid-submit disconnect → safe retry |
| Agency scope | confirm/cancel only own bookings | Neighbor agency cannot cancel yours |
| Queue after_commit | Notify only after real money success | No “paid” message before the ledger write |
| Constrained uploads | mime/size + delete path prefix | Dangerous files / arbitrary paths harder |
| Limited impersonation | Agency users only | Admin cannot steal every account |
| Database FKs | Block orphans / unsafe deletes | Last integrity defense layer |

### 11.2 Request defense map

```mermaid
flowchart LR
  R[Request] --> C[CSRF]
  C --> A[Session]
  A --> O[Role]
  O --> V[Panel verification]
  V --> F[Field validation]
  F --> S[Service + transaction]
  S --> D[InnoDB + FK]
  S --> Q[Queue after_commit]
```

### 11.3 Closed / open risks

| Severity | Topic | Status |
|----------|--------|--------|
| — | `hold_token` leak on seat map | **Fixed** |
| — | `permission` on money/sensitive routes | **Fixed** |
| — | `super_admin` across all panels | **Fixed** (Admin only) |
| — | CSP / session encryption in production | **Fixed** |
| High | Upload delete without ownership check | Open (intentionally out of this round) |
| Medium | KYC/receipts on public disk | Open (intentionally out of this round) |
| Medium | `APP_DEBUG` in local | Open (intentional); real servers must be `false` |

Known note: CSRF is re-enabled; image upload has a dedicated path and must stay behind CSRF+auth.

---

## 12) System reports and operation tracing

Goal: detect mismatches such as “sale recorded but wallet not debited” or the reverse.

| Piece | Path |
|-------|------|
| Table | `operation_logs` |
| Model | `app/Models/OperationLog.php` |
| Service | `OperationLogger` |
| Admin page | `/admin/system-reports` |
| Controller | `Admin\SystemReportController` |

Statuses: `started` → `success` | `failed` | `cancelled` | `partial`  
Stale in-progress ops older than ~5 minutes move toward failure when reports open (and via a periodic job).

### Operational log coverage

| Service / controller | Logged operations | Panel |
|----------------------|-------------------|-------|
| WalletService | credit/debit, reverse | agency / admin |
| TopupService | create / approve / reject | agency / admin |
| BookingService | confirm / cancel | agency / transport / admin |
| SeatInventoryService | hold / release / claim | agency |
| SettlementService | close / approve / markPaid | admin |
| ReconciliationService | rebuild / adjust / writeOff | admin |
| Agency BookingController | store / storeBatch | agency |
| Transport TripController | cancel | transport |

---

## 13) Phase and MVP status

Phases 0–4 for MVP are complete:

| Phase | Focus | Status |
|-------|--------|--------|
| 0 | Cleanup and base alignment | Done |
| 1 | Agency sales MVP (search, seats, tickets, PDF, wallet) | Done |
| 2 | Transport ops (fleet, routes, terminals, trips, manifests) | Done |
| 3 | Finance / reports / settlement / system reports | Done |
| 4 | Advanced (base surge/integration pages and similar) | Base pages; deep product incomplete |

### Ready / near-ready

- **Admin:** Agencies, Users, Roles (except full Show), Wallet, Cities, Bookings R/O, Trips R/O, Manifests, Audit, Impersonation, Transport companies, System reports  
- **Transport:** Register, Verification, Fleet, Routes, Terminals, Trips lifecycle, Staff  
- **Agency:** Bookings create/list/show/PDF, Wallet, Staff/Permissions, KYC, Register

**Development rules:**

1. New menu item ⇒ route + controller + Inertia page together.
2. Do not deepen advanced features (API channels, deep surge) without a product decision.
3. Deduplicate: one KYC flow, one schedule system, one canonical manifest.

---

## 14) Setup, manual tests, commands

### Test accounts (after `migrate:fresh --seed`)

| Panel | Email | Password |
|-------|--------|----------|
| Admin | superadmin@example.com | password |
| Agency | agency@test.com | password |
| Transport | transport@test.com | password |

Coordinated demo data (`CoordinatedDemoSeeder`): Afghanistan cities, real fleet/routes/terminals, **14 past days + today + 14 future days** with aligned bookings/wallet/settlement/manifests across the three panels.

### Quick ticket issuance test

1. Log in as `agency@test.com` / `password`
2. Issue ticket → e.g. origin **Kabul**, destination **Herat**
3. Today or up to 30 days ahead
4. Pick seats and issue (demo wallet balance is sufficient)

### Critical commands

```bash
php artisan migrate
php artisan db:seed
php artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default
php artisan schedule:work
php artisan config:clear
php artisan cache:clear
php artisan route:clear
```

Without a worker, jobs stay in the `jobs` table and notifications/PDFs will not be produced.

---

## 15) Key code files

| Topic | Path |
|-------|------|
| Routes | `routes/web.php` |
| Money | `app/Services/WalletService.php`, `TopupService.php`, `BookingService.php` |
| Seats | `app/Services/SeatInventoryService.php` |
| Safe trip delete | `app/Support/TripCascadeDeleter.php` |
| FK helper | `app/Support/ForeignKeyMigrator.php` |
| City display | `app/Support/CityDisplay.php` |
| Safe seat map | `app/Support/SeatMapPresenter.php` (or project equivalent) |
| Queues | `app/Jobs/*`, `config/queue.php` |
| City data | `database/data/afghanistan_cities.php` |
| Cursor architecture rule | `.cursor/rules/project-architecture.mdc` |
| Official docs | `docs/PROJECT_GUIDE.md` · `docs/PROJECT_GUIDE.en.md` |

---

## 16) One-page summary

1. Three panels with clear boundaries: oversight / carrier / sales.
2. Stack: Laravel 12 + Inertia/React 18 + Vite + Tailwind + MySQL InnoDB.
3. Money and seats are **synchronous and final**; notifications and PDF are **queued later**.
4. Database: InnoDB + 86 real FKs; trip delete via CascadeDeleter.
5. Cities use `city_id`; routes point at cities.
6. Multi-layer security (login, CSRF, roles, verification locks, permissions, wallet row locks, unique references, CSP, FKs).
7. System reports catch operational mismatches.
8. **This file (plus the Persian twin) is the only project documentation source.**

*Last aligned with code/database: December 2026.*
