# گزارش سیستم — فهرست کنترلرها، سرویس‌ها و پوشش لاگ

هدف: رصد موفقیت/شکست/نیمه‌تمام عملیات سه پنل برای تشخیص مغایرت مالی (مثلاً فروش ثبت شد ولی کیف‌پول نه).

## زیرساخت

| جزء | مسیر |
|-----|------|
| جدول | `operation_logs` |
| مدل | `app/Models/OperationLog.php` |
| لاگر | `app/Services/OperationLogger.php` |
| UI ادمین | `/admin/system-reports` |
| کنترلر | `Admin\SystemReportController` |

وضعیت‌ها: `started` → `success` | `failed` | `cancelled` | `partial`  
عملیات نیمه‌تمام قدیمی‌تر از ۵ دقیقه هنگام باز شدن صفحه گزارش به `failed` تبدیل می‌شوند.

## سرویس‌های عملیاتی و پوشش لاگ

| سرویس | عملیات لاگ‌شده | پنل مرتبط |
|--------|----------------|-----------|
| WalletService | credit/debit (`processTransaction`), reverseTransaction | agency / admin |
| TopupService | createTopupRequest, approveTopupRequest, rejectTopupRequest | agency / admin |
| BookingService | confirmBooking, cancelBooking | agency / transport / admin |
| SeatInventoryService | holdSeatForAgency, releaseHoldForAgency, claimSeatsForBooking | agency |
| SettlementService | close, approve, markPaid | admin |
| ReconciliationService | rebuildFromLedger, postAdjustment, writeOff | admin |
| AdvancedBookingService | holdSeat, createBooking, cancelBooking, refundBooking | agency (legacy/API) |
| AgencyBookingController | store, storeBatch | agency |
| TransportTripController | cancel | transport |

سرویس‌های کمکی بدون اثر مالی مستقیم (فعلاً خارج از لاگ عملیاتی): NotificationService, SecurityService, FraudDetectionService, TicketPdfService, ManifestFormatter, LicenseNumberGenerator, ScheduleService (زمان‌بندی خواندنی/ساخت سفر — در صورت نیاز بعدی اضافه شود).

## کنترلرهای سه پنل (فهرست)

### Admin (`/admin`)
- DashboardController, AgencyManagementController, UserController, RoleController
- WalletManagementController, ApprovalWorkflowController, FinanceController
- BookingController, TripController, CityController, ManifestController
- TransportCompanyController, AuditLogController, **SystemReportController**, ImpersonationController
- ReportController, SupportTicketController

### Agency (`/agency`, `/dashboard`)
- DashboardController, BookingController, HoldController, WalletController
- StaffController, UserController/UserManagementController, KycController
- ReportController, SupportController, ProfileController
- AgencyRegistrationController (عمومی)

### Transport (`/transport`)
- DashboardController, TripController, TripScheduleController, ScheduleController
- FleetController, RouteController, TerminalController, InventoryController
- BookingController, FinanceController, StaffController, VerificationController
- OperationsController, PlanningController, PricingController, CrmController
- ComplianceController, IntegrationController, ReportController, SettingsController, SupportController
- TransportRegistrationController (عمومی)

## جریان فرانت ↔ بک (عملیات مالی کلیدی)

1. آژانس: Hold صندلی → `SeatInventoryService` → ایجاد بلیت (`BookingController@store/storeBatch`) → تأیید (`BookingService@confirmBooking` + `WalletService@debit`)
2. آژانس: درخواست کریدیت → `TopupService@create` → ادمین تأیید → `approve` → `WalletService@credit`
3. آژانس/ترانسپورت: لغو بلیت → `BookingService@cancelBooking` (+ refund کیف‌پول)
4. ترانسپورت: لغو سفر → `TripController@cancel` (+ لغو بلیت‌های فعال)
5. ادمین: تسویه → `SettlementService` · تطبیق کیف‌پول → `ReconciliationService`

همه این مسیرها با `correlation_id` مشترک در گزارش سیستم قابل پیگیری‌اند.

## صف / بروکر (Laravel database queue)

`QUEUE_CONNECTION=database` با `after_commit=true`.

| Job | صف | منبع |
|-----|-----|------|
| ProcessBookingConfirmedJob | notifications | بعد از confirm مالی |
| CacheTicketPdfJob | pdf | از confirm job |
| ProcessBookingCancelledJob | notifications | بعد از cancel |
| SendTopupNotificationJob | notifications | create/approve/reject/processed |
| ReleaseExpiredHoldsJob | inventory | schedule هر دقیقه |
| ExpirePendingBookingsJob | inventory | schedule هر دقیقه |
| MarkStaleOperationLogsJob | ops | schedule هر ۵ دقیقه |
| GenerateTripsJob | ops | schedule روزانه |

Worker پیشنهادی:
`php artisan queue:work database --queue=notifications,pdf,inventory,ops,reports,default`

هسته مالی (Wallet / confirm-cancel / claim seat / settlement) عمداً sync می‌ماند.
