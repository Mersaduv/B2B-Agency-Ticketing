<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PublicController;
use App\Http\Controllers\Admin\AgencyManagementController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Admin\CityController;
use App\Http\Controllers\Agency\KycController;
use App\Http\Controllers\Agency\DashboardController;
use App\Http\Controllers\Agency\UserController;
use App\Http\Controllers\Agency\StaffController;
use App\Http\Controllers\Agency\UserManagementController;
use App\Http\Controllers\Agency\PermissionController as AgencyPermissionController;
use App\Http\Controllers\Agency\WalletController;
use App\Http\Controllers\Admin\WalletManagementController;
use App\Http\Controllers\Admin\ManifestController;
use App\Http\Controllers\Api\ImageUploadController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

// Public routes for bus search
Route::get('/bus/{slug}', [PublicController::class, 'showRoute'])->name('bus.route');

// Agency registration routes
Route::get('/agency/register', [App\Http\Controllers\AgencyRegistrationController::class, 'show'])->name('agency.register');
Route::post('/agency/register', [App\Http\Controllers\AgencyRegistrationController::class, 'store'])->name('agency.register.store');

// Transport Company registration routes
// Registration Selection Page
Route::get('/register/select', function () {
    return Inertia::render('Register/Index');
})->name('register.select');

Route::get('/transport/register', [App\Http\Controllers\TransportRegistrationController::class, 'show'])->name('transport.register');
Route::post('/transport/register', [App\Http\Controllers\TransportRegistrationController::class, 'store'])->name('transport.register.store');

// API routes for provinces
Route::get('/api/provinces', [App\Http\Controllers\Api\ProvinceController::class, 'index'])->name('api.provinces');
Route::get('/api/provinces/search', [App\Http\Controllers\Api\ProvinceController::class, 'search'])->name('api.provinces.search');

// Admin routes - Only admin can access
Route::prefix('admin')->middleware(['auth', 'role:admin,super_admin', 'log.activity'])->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class])->group(function () {
    Route::get('/', function () {
        return Inertia::render('Admin/Dashboard');
    })->name('admin.dashboard');

    Route::get('/dashboard', function () {
        return Inertia::render('Admin/Dashboard');
    })->name('admin.dashboard.show');

    // Agency Management
    Route::get('/agencies', [AgencyManagementController::class, 'index'])->name('admin.agencies.index');
    Route::get('/agencies/users', [AgencyManagementController::class, 'users'])->name('admin.agencies.users');
    Route::get('/agencies/{agency}', [AgencyManagementController::class, 'show'])->name('admin.agencies.show');
    Route::put('/agencies/{agency}', [AgencyManagementController::class, 'update'])->name('admin.agencies.update');
    Route::delete('/agencies/{agency}', [AgencyManagementController::class, 'destroy'])->name('admin.agencies.destroy');
    Route::post('/agencies/{agency}/approve', [AgencyManagementController::class, 'approve'])->name('admin.agencies.approve');
    Route::post('/agencies/{agency}/reject', [AgencyManagementController::class, 'reject'])->name('admin.agencies.reject');
    Route::post('/agencies/{agency}/suspend', [AgencyManagementController::class, 'suspend'])->name('admin.agencies.suspend');
    Route::post('/agencies/{agency}/unsuspend', [AgencyManagementController::class, 'unsuspend'])->name('admin.agencies.unsuspend');
    Route::post('/agencies/{agency}/kyc/approve', [AgencyManagementController::class, 'approveKyc'])->name('admin.agencies.kyc.approve');
    Route::post('/agencies/{agency}/kyc/reject', [AgencyManagementController::class, 'rejectKyc'])->name('admin.agencies.kyc.reject');
    Route::post('/agencies/{agency}/kyc/status', [AgencyManagementController::class, 'updateKycStatus'])->name('admin.agencies.kyc.status');

    // Roles Management
    Route::get('/roles', [RoleController::class, 'index'])->name('admin.roles.index');
    Route::get('/roles/create', [RoleController::class, 'create'])->name('admin.roles.create');
    Route::post('/roles', [RoleController::class, 'store'])->name('admin.roles.store');
    Route::get('/roles/{role}', [RoleController::class, 'show'])->name('admin.roles.show');
    Route::get('/roles/{role}/edit', [RoleController::class, 'edit'])->name('admin.roles.edit');
    Route::put('/roles/{role}', [RoleController::class, 'update'])->name('admin.roles.update');
    Route::delete('/roles/{role}', [RoleController::class, 'destroy'])->name('admin.roles.destroy');
    Route::post('/roles/{role}/toggle-status', [RoleController::class, 'toggleStatus'])->name('admin.roles.toggle-status');
    Route::post('/roles/{role}/duplicate', [RoleController::class, 'duplicate'])->name('admin.roles.duplicate');

    // Users Management Routes
    Route::get('/users', [AdminUserController::class, 'index'])->name('admin.users.index');
    Route::get('/users/create', [AdminUserController::class, 'create'])->name('admin.users.create');
    Route::post('/users', [AdminUserController::class, 'store'])->name('admin.users.store');
    Route::get('/users/{user}', [AdminUserController::class, 'show'])->name('admin.users.show');
    Route::get('/users/{user}/edit', [AdminUserController::class, 'edit'])->name('admin.users.edit');
    Route::put('/users/{user}', [AdminUserController::class, 'update'])->name('admin.users.update');
    Route::delete('/users/{user}', [AdminUserController::class, 'destroy'])->name('admin.users.destroy');
    Route::post('/users/{user}/toggle-status', [AdminUserController::class, 'toggleStatus'])->name('admin.users.toggle-status');

    // Audit Logs Routes
    Route::get('/audit-logs', [App\Http\Controllers\Admin\AuditLogController::class, 'index'])->name('admin.audit-logs.index');
    Route::get('/audit-logs/{auditLog}', [App\Http\Controllers\Admin\AuditLogController::class, 'show'])->name('admin.audit-logs.show');

    // Impersonation Routes
    Route::get('/impersonation', [App\Http\Controllers\Admin\ImpersonationController::class, 'index'])->name('admin.impersonation.index');
    Route::post('/impersonation/start', [App\Http\Controllers\Admin\ImpersonationController::class, 'start'])->name('admin.impersonation.start');
    Route::post('/impersonation/stop', [App\Http\Controllers\Admin\ImpersonationController::class, 'stop'])->name('admin.impersonation.stop');

    // KYC Review Routes
    Route::get('/kyc-review', [App\Http\Controllers\Admin\KycReviewController::class, 'index'])->name('admin.kyc-review.index');
    Route::post('/agencies/{agency}/approve-kyc', [App\Http\Controllers\Admin\KycReviewController::class, 'approve'])->name('admin.agencies.approve-kyc');
    Route::post('/agencies/{agency}/reject-kyc', [App\Http\Controllers\Admin\KycReviewController::class, 'reject'])->name('admin.agencies.reject-kyc');
    Route::post('/agencies/{agency}/under-review', [App\Http\Controllers\Admin\KycReviewController::class, 'setUnderReview'])->name('admin.agencies.under-review');

    // Transport Companies Management
    Route::get('/transport-companies', [App\Http\Controllers\Admin\TransportCompanyController::class, 'index'])->name('admin.transport-companies.index');
    Route::get('/transport-companies/users', [App\Http\Controllers\Admin\TransportCompanyController::class, 'users'])->name('admin.transport-companies.users');
    Route::get('/transport-companies/{company}', [App\Http\Controllers\Admin\TransportCompanyController::class, 'show'])->name('admin.transport-companies.show');
    Route::put('/transport-companies/{company}', [App\Http\Controllers\Admin\TransportCompanyController::class, 'update'])->name('admin.transport-companies.update');
    Route::post('/transport-companies/{company}/approve', [App\Http\Controllers\Admin\TransportCompanyController::class, 'approve'])->name('admin.transport-companies.approve');
    Route::post('/transport-companies/{company}/reject', [App\Http\Controllers\Admin\TransportCompanyController::class, 'reject'])->name('admin.transport-companies.reject');
    Route::post('/transport-companies/{company}/suspend', [App\Http\Controllers\Admin\TransportCompanyController::class, 'suspend'])->name('admin.transport-companies.suspend');
    Route::post('/transport-companies/{company}/unsuspend', [App\Http\Controllers\Admin\TransportCompanyController::class, 'unsuspend'])->name('admin.transport-companies.unsuspend');

    // Transport Companies Verification
    Route::get('/transport-companies/verification/review', [App\Http\Controllers\Admin\TransportCompanyController::class, 'verificationReview'])->name('admin.transport-companies.verification-review');
    Route::post('/transport-companies/{company}/approve-verification', [App\Http\Controllers\Admin\TransportCompanyController::class, 'approveVerification'])->name('admin.transport-companies.approve-verification');
    Route::post('/transport-companies/{company}/reject-verification', [App\Http\Controllers\Admin\TransportCompanyController::class, 'rejectVerification'])->name('admin.transport-companies.reject-verification');
    Route::post('/transport-companies/{company}/under-review', [App\Http\Controllers\Admin\TransportCompanyController::class, 'setUnderReview'])->name('admin.transport-companies.under-review');

    // Wallet Management Routes
    Route::prefix('wallet')->middleware(['wallet.security'])->group(function () {
        Route::get('/stats', [WalletManagementController::class, 'walletStats'])->name('admin.wallet.stats');
        Route::get('/topup-requests', [WalletManagementController::class, 'topupRequests'])->name('admin.wallet.topup-requests.index');
        Route::get('/topup-requests/{id}', [WalletManagementController::class, 'getTopupRequest'])->name('admin.wallet.topup-requests.show');
        Route::post('/topup-requests/{id}/approve', [WalletManagementController::class, 'approveTopupRequest'])->name('admin.wallet.topup-requests.approve');
        Route::post('/topup-requests/{id}/reject', [WalletManagementController::class, 'rejectTopupRequest'])->name('admin.wallet.topup-requests.reject');
        Route::get('/transactions', [WalletManagementController::class, 'transactions'])->name('admin.wallet.transactions.index');
        Route::post('/transactions/{id}/reverse', [WalletManagementController::class, 'reverseTransaction'])->name('admin.wallet.transactions.reverse');
    });

    // Trip Management Routes
    Route::prefix('trips')->group(function () {
        Route::get('/', [App\Http\Controllers\Admin\TripController::class, 'index'])->name('admin.trips.index');
        Route::get('/analytics', [App\Http\Controllers\Admin\TripController::class, 'analytics'])->name('admin.trips.analytics');
        Route::get('/{trip}', [App\Http\Controllers\Admin\TripController::class, 'show'])->name('admin.trips.show');
        Route::post('/{trip}/status', [App\Http\Controllers\Admin\TripController::class, 'updateStatus'])->name('admin.trips.update-status');
        Route::get('/api/stats', [App\Http\Controllers\Admin\TripController::class, 'getStats'])->name('admin.trips.stats');
    });

    // Cities Management Routes
    Route::get('/cities', [CityController::class, 'index'])->name('admin.cities.index');
    Route::post('/cities', [CityController::class, 'store'])->name('admin.cities.store');
    Route::put('/cities/{city}', [CityController::class, 'update'])->name('admin.cities.update');
    Route::delete('/cities/{city}', [CityController::class, 'destroy'])->name('admin.cities.destroy');

    // Booking Management Routes (All Tickets)
    Route::prefix('bookings')->group(function () {
        Route::get('/', [App\Http\Controllers\Admin\BookingController::class, 'index'])->name('admin.bookings.index');
        Route::get('/{id}', [App\Http\Controllers\Admin\BookingController::class, 'show'])->name('admin.bookings.show');
        Route::get('/export/data', [App\Http\Controllers\Admin\BookingController::class, 'export'])->name('admin.bookings.export');
        Route::post('/bulk/update-status', [App\Http\Controllers\Admin\BookingController::class, 'bulkUpdateStatus'])->name('admin.bookings.bulk-update-status');
        Route::get('/api/analytics', [App\Http\Controllers\Admin\BookingController::class, 'analytics'])->name('admin.bookings.analytics');
    });

    Route::get('/manifests', [ManifestController::class, 'index'])->name('admin.manifests.index');
    Route::get('/manifests/{trip}', [ManifestController::class, 'show'])->name('admin.manifests.show');

    // Approval Workflows Management Routes
    Route::prefix('approval-workflows')->group(function () {
        Route::get('/', [App\Http\Controllers\Admin\ApprovalWorkflowController::class, 'index'])->name('admin.approval-workflows.index');
        Route::get('/create', [App\Http\Controllers\Admin\ApprovalWorkflowController::class, 'create'])->name('admin.approval-workflows.create');
        Route::post('/', [App\Http\Controllers\Admin\ApprovalWorkflowController::class, 'store'])->name('admin.approval-workflows.store');
        Route::get('/{approvalWorkflow}', [App\Http\Controllers\Admin\ApprovalWorkflowController::class, 'show'])->name('admin.approval-workflows.show');
        Route::get('/{approvalWorkflow}/edit', [App\Http\Controllers\Admin\ApprovalWorkflowController::class, 'edit'])->name('admin.approval-workflows.edit');
        Route::put('/{approvalWorkflow}', [App\Http\Controllers\Admin\ApprovalWorkflowController::class, 'update'])->name('admin.approval-workflows.update');
        Route::delete('/{approvalWorkflow}', [App\Http\Controllers\Admin\ApprovalWorkflowController::class, 'destroy'])->name('admin.approval-workflows.destroy');
        Route::post('/{approvalWorkflow}/toggle-status', [App\Http\Controllers\Admin\ApprovalWorkflowController::class, 'toggleStatus'])->name('admin.approval-workflows.toggle-status');
    });

});

// Transport Operator routes - Only transport company users can access
Route::prefix('transport')->middleware(['auth', 'role:transport_admin,transport_manager', 'transport.verification', 'log.activity'])->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class])->group(function () {
    Route::get('/', [App\Http\Controllers\Transport\DashboardController::class, 'index'])->name('transport.dashboard');

    // Fleet Management
    Route::get('/fleet/vehicles', [App\Http\Controllers\Transport\FleetController::class, 'vehicles'])->name('transport.fleet.vehicles');
    Route::get('/fleet/vehicles/create', [App\Http\Controllers\Transport\FleetController::class, 'createVehicle'])->name('transport.fleet.vehicles.create');
    Route::post('/fleet/vehicles', [App\Http\Controllers\Transport\FleetController::class, 'storeVehicle'])->name('transport.fleet.vehicles.store');
    Route::get('/fleet/vehicles/{vehicle}', [App\Http\Controllers\Transport\FleetController::class, 'showVehicle'])->name('transport.fleet.vehicles.show');
    Route::get('/fleet/vehicles/{vehicle}/edit', [App\Http\Controllers\Transport\FleetController::class, 'editVehicle'])->name('transport.fleet.vehicles.edit');
    Route::put('/fleet/vehicles/{vehicle}', [App\Http\Controllers\Transport\FleetController::class, 'updateVehicle'])->name('transport.fleet.vehicles.update');
    Route::delete('/fleet/vehicles/{vehicle}', [App\Http\Controllers\Transport\FleetController::class, 'destroyVehicle'])->name('transport.fleet.vehicles.destroy');

    // Drivers Management
    Route::get('/fleet/drivers', [App\Http\Controllers\Transport\FleetController::class, 'drivers'])->name('transport.fleet.drivers');
    Route::get('/fleet/drivers/create', [App\Http\Controllers\Transport\FleetController::class, 'createDriver'])->name('transport.fleet.drivers.create');
    Route::post('/fleet/drivers', [App\Http\Controllers\Transport\FleetController::class, 'storeDriver'])->name('transport.fleet.drivers.store');
    Route::get('/fleet/drivers/{driver}/edit', [App\Http\Controllers\Transport\FleetController::class, 'editDriver'])->name('transport.fleet.drivers.edit');
    Route::put('/fleet/drivers/{driver}', [App\Http\Controllers\Transport\FleetController::class, 'updateDriver'])->name('transport.fleet.drivers.update');
    Route::delete('/fleet/drivers/{driver}', [App\Http\Controllers\Transport\FleetController::class, 'destroyDriver'])->name('transport.fleet.drivers.destroy');

    // Maintenance
    Route::get('/fleet/maintenance', [App\Http\Controllers\Transport\FleetController::class, 'maintenance'])->name('transport.fleet.maintenance');
    Route::post('/fleet/maintenance', [App\Http\Controllers\Transport\FleetController::class, 'storeMaintenance'])->name('transport.fleet.maintenance.store');

    // Routes Management
    Route::get('/routes', [App\Http\Controllers\Transport\RouteController::class, 'index'])->name('transport.routes.index');
    Route::get('/routes/create', [App\Http\Controllers\Transport\RouteController::class, 'create'])->name('transport.routes.create');
    Route::post('/routes', [App\Http\Controllers\Transport\RouteController::class, 'store'])->name('transport.routes.store');
    Route::get('/routes/{route}', [App\Http\Controllers\Transport\RouteController::class, 'show'])->name('transport.routes.show');
    Route::get('/routes/{route}/edit', [App\Http\Controllers\Transport\RouteController::class, 'edit'])->name('transport.routes.edit');
    Route::put('/routes/{route}', [App\Http\Controllers\Transport\RouteController::class, 'update'])->name('transport.routes.update');
    Route::delete('/routes/{route}', [App\Http\Controllers\Transport\RouteController::class, 'destroy'])->name('transport.routes.destroy');

    // Stops/Terminals
    Route::get('/routes/stops', [App\Http\Controllers\Transport\RouteController::class, 'stops'])->name('transport.routes.stops');
    Route::post('/routes/stops', [App\Http\Controllers\Transport\RouteController::class, 'storeStop'])->name('transport.routes.stops.store');

    // Trips Management
    Route::get('/trips/upcoming', [App\Http\Controllers\Transport\TripController::class, 'upcoming'])->name('transport.trips.upcoming');
    Route::get('/trips/cancelled', [App\Http\Controllers\Transport\TripController::class, 'cancelled'])->name('transport.trips.cancelled');
    Route::get('/trips/cancel', [App\Http\Controllers\Transport\TripController::class, 'showCancelForm'])->name('transport.trips.cancel.form');
    Route::get('/trips/create', [App\Http\Controllers\Transport\TripController::class, 'create'])->name('transport.trips.create');
    Route::post('/trips', [App\Http\Controllers\Transport\TripController::class, 'store'])->name('transport.trips.store');
    Route::post('/trips/uncancel-exception', [App\Http\Controllers\Transport\TripController::class, 'uncancel'])->name('transport.trips.uncancel-exception');
    Route::post('/trips/{trip}/cancel', [App\Http\Controllers\Transport\TripController::class, 'cancel'])->name('transport.trips.cancel');
    Route::post('/trips/{trip}/uncancel', [App\Http\Controllers\Transport\TripController::class, 'uncancel'])->name('transport.trips.uncancel');
    Route::get('/trips/status', [App\Http\Controllers\Transport\TripController::class, 'statusIndex'])->name('transport.trips.status');
    Route::get('/trips/status/{trip}', [App\Http\Controllers\Transport\TripController::class, 'statusShow'])->name('transport.trips.status.show');
    Route::get('/trips/{trip}', [App\Http\Controllers\Transport\TripController::class, 'show'])->name('transport.trips.show');
    Route::get('/trips/{trip}/edit', [App\Http\Controllers\Transport\TripController::class, 'edit'])->name('transport.trips.edit');
    Route::put('/trips/{trip}', [App\Http\Controllers\Transport\TripController::class, 'update'])->name('transport.trips.update');
    Route::delete('/trips/{trip}', [App\Http\Controllers\Transport\TripController::class, 'destroy'])->name('transport.trips.destroy');
    Route::get('/trips/{trip}/manifest', [App\Http\Controllers\Transport\TripController::class, 'manifest'])->name('transport.trips.manifest');
    Route::get('/trips/{trip}/manifest/print', [App\Http\Controllers\Transport\TripController::class, 'printManifest'])->name('transport.trips.manifest.print');
    Route::get('/trips/{trip}/manifest/download', [App\Http\Controllers\Transport\TripController::class, 'downloadManifest'])->name('transport.trips.manifest.download');

    // Seat Management
    Route::get('/trips/{trip}/seat-map', [App\Http\Controllers\Transport\TripController::class, 'seatMap'])->name('transport.trips.seat-map');
    Route::post('/trips/{trip}/seat-map', [App\Http\Controllers\Transport\TripController::class, 'updateSeatMap'])->name('transport.trips.seat-map.update');

    // Inventory & Availability
    Route::get('/inventory/seat-availability', [App\Http\Controllers\Transport\InventoryController::class, 'seatAvailability'])->name('transport.inventory.seat-availability');
    Route::get('/inventory/hold-rules', [App\Http\Controllers\Transport\InventoryController::class, 'holdRules'])->name('transport.inventory.hold-rules');
    Route::get('/inventory/blocked-seats', [App\Http\Controllers\Transport\InventoryController::class, 'blockedSeats'])->name('transport.inventory.blocked-seats');

    // Pricing & Rules
    Route::get('/pricing/base-fares', [App\Http\Controllers\Transport\PricingController::class, 'baseFares'])->name('transport.pricing.base-fares');
    Route::get('/pricing/dynamic', [App\Http\Controllers\Transport\PricingController::class, 'dynamic'])->name('transport.pricing.dynamic');
    Route::get('/pricing/discounts', [App\Http\Controllers\Transport\PricingController::class, 'discounts'])->name('transport.pricing.discounts');
    Route::get('/pricing/commission', [App\Http\Controllers\Transport\PricingController::class, 'commission'])->name('transport.pricing.commission');

    // Integration & Channels
    Route::get('/integration/api-keys', [App\Http\Controllers\Transport\IntegrationController::class, 'apiKeys'])->name('transport.integration.api-keys');
    Route::get('/integration/channels', [App\Http\Controllers\Transport\IntegrationController::class, 'channels'])->name('transport.integration.channels');
    Route::get('/integration/sync-logs', [App\Http\Controllers\Transport\IntegrationController::class, 'syncLogs'])->name('transport.integration.sync-logs');

    // Operations
    Route::get('/operations/checkin', [App\Http\Controllers\Transport\OperationsController::class, 'checkin'])->name('transport.operations.checkin');
    Route::get('/operations/delays', [App\Http\Controllers\Transport\OperationsController::class, 'delays'])->name('transport.operations.delays');
    Route::get('/operations/incidents', [App\Http\Controllers\Transport\OperationsController::class, 'incidents'])->name('transport.operations.incidents');
    Route::get('/operations/mobile-app', [App\Http\Controllers\Transport\OperationsController::class, 'mobileApp'])->name('transport.operations.mobile-app');

    // Finance & Settlements
    Route::get('/finance/sales-dashboard', [App\Http\Controllers\Transport\FinanceController::class, 'salesDashboard'])->name('transport.finance.sales-dashboard');
    Route::get('/finance/payouts', [App\Http\Controllers\Transport\FinanceController::class, 'payouts'])->name('transport.finance.payouts');
    Route::get('/finance/invoices', [App\Http\Controllers\Transport\FinanceController::class, 'invoices'])->name('transport.finance.invoices');
    Route::get('/finance/refunds', [App\Http\Controllers\Transport\FinanceController::class, 'refunds'])->name('transport.finance.refunds');

    // Reports & Analytics
    Route::get('/reports/occupancy', [App\Http\Controllers\Transport\ReportController::class, 'occupancy'])->name('transport.reports.occupancy');
    Route::get('/reports/revenue', [App\Http\Controllers\Transport\ReportController::class, 'revenue'])->name('transport.reports.revenue');
    Route::get('/reports/driver-performance', [App\Http\Controllers\Transport\ReportController::class, 'driverPerformance'])->name('transport.reports.driver-performance');
    Route::get('/reports/export', [App\Http\Controllers\Transport\ReportController::class, 'export'])->name('transport.reports.export');

    // Compliance & Documents
    Route::get('/compliance/certificates', [App\Http\Controllers\Transport\ComplianceController::class, 'certificates'])->name('transport.compliance.certificates');
    Route::get('/compliance/audit-trail', [App\Http\Controllers\Transport\ComplianceController::class, 'auditTrail'])->name('transport.compliance.audit-trail');

    // Staff Management Routes
    Route::get('/staff', [App\Http\Controllers\Transport\StaffController::class, 'index'])->name('transport.staff.index');
    Route::get('/staff/create', [App\Http\Controllers\Transport\StaffController::class, 'create'])->name('transport.staff.create');
    Route::post('/staff', [App\Http\Controllers\Transport\StaffController::class, 'store'])->name('transport.staff.store');
    Route::get('/staff/{staff}/edit', [App\Http\Controllers\Transport\StaffController::class, 'edit'])->name('transport.staff.edit');
    Route::put('/staff/{staff}', [App\Http\Controllers\Transport\StaffController::class, 'update'])->name('transport.staff.update');
    Route::put('/staff/{staff}/status', [App\Http\Controllers\Transport\StaffController::class, 'updateStatus'])->name('transport.staff.update-status');
    Route::delete('/staff/{staff}', [App\Http\Controllers\Transport\StaffController::class, 'destroy'])->name('transport.staff.destroy');

    // Verification (under Staff Management)
    Route::get('/staff/verification', [App\Http\Controllers\Transport\VerificationController::class, 'index'])->name('transport.staff.verification');
    Route::post('/staff/verification', [App\Http\Controllers\Transport\VerificationController::class, 'store'])->name('transport.staff.verification.store');
    Route::put('/staff/verification', [App\Http\Controllers\Transport\VerificationController::class, 'update'])->name('transport.staff.verification.update');

    // Company Profile (under Staff Management)
    Route::get('/staff/company-profile', [App\Http\Controllers\Transport\SettingsController::class, 'companyProfile'])->name('transport.staff.company-profile');
    Route::put('/staff/company-profile', [App\Http\Controllers\Transport\SettingsController::class, 'updateCompanyProfile'])->name('transport.staff.company-profile.update');

    // Users & Roles (under Staff Management)
    Route::get('/staff/users-roles', [App\Http\Controllers\Transport\SettingsController::class, 'usersRoles'])->name('transport.staff.users-roles');

    // Settings
    Route::get('/settings/notifications', [App\Http\Controllers\Transport\SettingsController::class, 'notifications'])->name('transport.settings.notifications');
    Route::get('/settings/audit-logs', [App\Http\Controllers\Transport\SettingsController::class, 'auditLogs'])->name('transport.settings.audit-logs');

    // Route Analytics & Planning
    Route::get('/routes/analytics', [App\Http\Controllers\Transport\RouteController::class, 'analytics'])->name('transport.routes.analytics');
    Route::get('/routes/schedule', [App\Http\Controllers\Transport\RouteController::class, 'schedule'])->name('transport.routes.schedule');
    Route::get('/routes/planning', [App\Http\Controllers\Transport\RouteController::class, 'planning'])->name('transport.routes.planning');

    // Route Stops Management
    Route::get('/routes/stops', [App\Http\Controllers\Transport\RouteController::class, 'stops'])->name('transport.routes.stops');
    Route::post('/routes/stops', [App\Http\Controllers\Transport\RouteController::class, 'storeStop'])->name('transport.routes.stops.store');
    Route::put('/routes/stops/{stop}', [App\Http\Controllers\Transport\RouteController::class, 'updateStop'])->name('transport.routes.stops.update');
    Route::delete('/routes/stops/{stop}', [App\Http\Controllers\Transport\RouteController::class, 'destroyStop'])->name('transport.routes.stops.destroy');

            // Schedule Management
            Route::prefix('schedules')->name('schedules.')->group(function () {
                Route::get('/', [App\Http\Controllers\Transport\TripScheduleController::class, 'index'])->name('index');
                Route::get('/create', [App\Http\Controllers\Transport\TripScheduleController::class, 'create'])->name('create');
                Route::post('/', [App\Http\Controllers\Transport\TripScheduleController::class, 'store'])->name('store');
                Route::get('/{schedule}', [App\Http\Controllers\Transport\TripScheduleController::class, 'show'])->name('show');
                Route::get('/{schedule}/edit', [App\Http\Controllers\Transport\TripScheduleController::class, 'edit'])->name('edit');
                Route::put('/{schedule}', [App\Http\Controllers\Transport\TripScheduleController::class, 'update'])->name('update');
                Route::delete('/{schedule}', [App\Http\Controllers\Transport\TripScheduleController::class, 'destroy'])->name('destroy');
                Route::post('/{schedule}/toggle-status', [App\Http\Controllers\Transport\TripScheduleController::class, 'toggleStatus'])->name('toggle-status');
                Route::post('/{schedule}/generate-trip', [App\Http\Controllers\Transport\TripScheduleController::class, 'generateTrips'])->name('generate-trip');
            });

    // Planning Management
    Route::prefix('planning')->name('planning.')->group(function () {
        Route::get('/', [App\Http\Controllers\Transport\PlanningController::class, 'index'])->name('index');
        Route::get('/routes', [App\Http\Controllers\Transport\PlanningController::class, 'routes'])->name('routes');
        Route::get('/vehicles', [App\Http\Controllers\Transport\PlanningController::class, 'vehicles'])->name('vehicles');
        Route::get('/drivers', [App\Http\Controllers\Transport\PlanningController::class, 'drivers'])->name('drivers');
        Route::get('/capacity', [App\Http\Controllers\Transport\PlanningController::class, 'capacity'])->name('capacity');
        Route::get('/revenue', [App\Http\Controllers\Transport\PlanningController::class, 'revenue'])->name('revenue');
        Route::get('/report', [App\Http\Controllers\Transport\PlanningController::class, 'report'])->name('report');
    });

    // Redirects for backward compatibility
    Route::redirect('/verification', '/staff/verification');
    Route::redirect('/settings/company-profile', '/staff/company-profile');
    Route::redirect('/settings/users-roles', '/staff/users-roles');
});

// Agency routes - Only agency users can access
Route::prefix('agency')->middleware(['auth', 'role:agency_manager,agency_agent,agency_counter', 'agency.verification', 'log.activity'])->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class])->group(function () {
    Route::get('/', function () {
        return Inertia::render('Agency/Dashboard');
    })->name('agency.dashboard');

    Route::get('/kyc', [KycController::class, 'index'])->name('agency.kyc.index');
    Route::post('/kyc', [KycController::class, 'store'])->name('agency.kyc.store');
    Route::put('/kyc', [KycController::class, 'update'])->name('agency.kyc.update');

    // Consolidated User and Staff Management
    Route::get('/user-management', [UserManagementController::class, 'index'])->name('agency.user-management.index');

    // User Management Routes
    Route::get('/users', [UserController::class, 'index'])->name('agency.users.index');
    Route::get('/users/create', [UserController::class, 'create'])->name('agency.users.create');
    Route::post('/users', [UserController::class, 'store'])->name('agency.users.store');
    Route::get('/users/{user}/edit', [UserController::class, 'edit'])->name('agency.users.edit');
    Route::put('/users/{user}', [UserController::class, 'update'])->name('agency.users.update');
    Route::delete('/users/{user}', [UserController::class, 'destroy'])->name('agency.users.destroy');

    // Staff Management Routes
    Route::get('/staff', [StaffController::class, 'index'])->name('agency.staff.index');
    Route::get('/staff/create', [StaffController::class, 'create'])->name('agency.staff.create');
    Route::post('/staff', [StaffController::class, 'store'])->name('agency.staff.store');
    Route::get('/staff/{staff}/edit', [StaffController::class, 'edit'])->name('agency.staff.edit');
    Route::put('/staff/{staff}', [StaffController::class, 'update'])->name('agency.staff.update');
    Route::put('/staff/{staff}/status', [StaffController::class, 'updateStatus'])->name('agency.staff.update-status');
    Route::delete('/staff/{staff}', [StaffController::class, 'destroy'])->name('agency.staff.destroy');

    // Permissions Management Routes (under Staff Management)
    Route::get('/staff/permissions', [AgencyPermissionController::class, 'index'])->name('agency.staff.permissions');
    Route::get('/staff/permissions/{role}', [AgencyPermissionController::class, 'show'])->name('agency.staff.permissions.show');
    Route::get('/staff/permissions/{role}/edit', [AgencyPermissionController::class, 'edit'])->name('agency.staff.permissions.edit');
    Route::put('/staff/permissions/{role}', [AgencyPermissionController::class, 'update'])->name('agency.staff.permissions.update');
    Route::post('/staff/permissions/assign/{user}', [AgencyPermissionController::class, 'assignToUser'])->name('agency.staff.permissions.assign-user');

    // Wallet Management Routes
    Route::prefix('wallet')->middleware(['wallet.security'])->group(function () {
        Route::get('/', [WalletController::class, 'index'])->name('agency.wallet.index');
        Route::get('/transactions', [WalletController::class, 'transactions'])->name('agency.wallet.transactions');
        Route::get('/topup-requests/create', [WalletController::class, 'createTopupRequestForm'])->name('agency.wallet.topup-requests.create-form');
        Route::post('/topup-requests', [WalletController::class, 'createTopupRequest'])->name('agency.wallet.topup-requests.create');
        Route::get('/topup-requests', [WalletController::class, 'topupRequests'])->name('agency.wallet.topup-requests.index');
        Route::get('/topup-requests/{id}', [WalletController::class, 'getTopupRequest'])->name('agency.wallet.topup-requests.show');
    });

    // Cancel route without wallet security middleware to avoid CSRF issues
    Route::delete('/wallet/topup-requests/{id}', [WalletController::class, 'cancelTopupRequest'])
        ->name('agency.wallet.topup-requests.cancel');

    // Booking Management Routes
    Route::prefix('bookings')->group(function () {
        Route::get('/', [App\Http\Controllers\Agency\BookingController::class, 'index'])->name('agency.bookings.index');
        Route::get('/search', [App\Http\Controllers\Agency\BookingController::class, 'search'])->name('agency.bookings.search');
        Route::get('/create', [App\Http\Controllers\Agency\BookingController::class, 'create'])->name('agency.bookings.create');
        Route::post('/search-trips', [App\Http\Controllers\Agency\BookingController::class, 'searchTrips'])->name('agency.bookings.search-trips');
        Route::post('/materialize-trip', [App\Http\Controllers\Agency\BookingController::class, 'materializeTrip'])->name('agency.bookings.materialize-trip');
        Route::get('/trips/{trip}/seats', [App\Http\Controllers\Agency\BookingController::class, 'getSeats'])->name('agency.bookings.trips.seats');
        Route::post('/hold-seat', [App\Http\Controllers\Agency\BookingController::class, 'holdSeat'])->name('agency.bookings.hold-seat');
        Route::post('/release-seat', [App\Http\Controllers\Agency\BookingController::class, 'releaseSeat'])->name('agency.bookings.release-seat');
        Route::post('/', [App\Http\Controllers\Agency\BookingController::class, 'store'])->name('agency.bookings.store');
        Route::post('/batch', [App\Http\Controllers\Agency\BookingController::class, 'storeBatch'])->name('agency.bookings.store.batch');
        Route::get('/{id}', [App\Http\Controllers\Agency\BookingController::class, 'show'])->name('agency.bookings.show');
        Route::get('/{id}/download', [App\Http\Controllers\Agency\BookingController::class, 'download'])->name('agency.bookings.download');
        Route::get('/{id}/print', [App\Http\Controllers\Agency\BookingController::class, 'print'])->name('agency.bookings.print');
        Route::post('/{id}/confirm', [App\Http\Controllers\Agency\BookingController::class, 'confirm'])->name('agency.bookings.confirm');
        Route::post('/{id}/cancel', [App\Http\Controllers\Agency\BookingController::class, 'cancel'])->name('agency.bookings.cancel');
        Route::get('/api/bookings', [App\Http\Controllers\Agency\BookingController::class, 'getBookings'])->name('agency.bookings.api');
        Route::get('/api/routes', [App\Http\Controllers\Agency\BookingController::class, 'getRoutes'])->name('agency.bookings.routes');
        Route::get('/api/companies', [App\Http\Controllers\Agency\BookingController::class, 'getCompanies'])->name('agency.bookings.companies');
    });

    // Redirects for backward compatibility
    Route::redirect('/user-management', '/staff');
    Route::redirect('/permissions', '/staff/permissions');
    Route::redirect('/permissions/{role}', '/staff/permissions/{role}');
});

// Agency dashboard - Only agency users can access
Route::get('/dashboard', [DashboardController::class, 'index'])->middleware(['auth', 'role:agency_manager,agency_agent,agency_counter'])->name('dashboard');

Route::middleware('auth')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class])->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Logout route
    Route::post('/logout', [App\Http\Controllers\Auth\AuthenticatedSessionController::class, 'destroy'])->name('logout');
});

// API Routes for Image Upload (without CSRF protection)
Route::middleware(['auth'])->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class])->group(function () {
    Route::post('/api/upload-image', [ImageUploadController::class, 'upload'])->name('api.upload-image');
    Route::delete('/api/delete-image', [ImageUploadController::class, 'delete'])->name('api.delete-image');
});

// Debug route for testing upload
Route::get('/api/test-upload', function() {
    return response()->json([
        'upload_max_filesize' => ini_get('upload_max_filesize'),
        'post_max_size' => ini_get('post_max_size'),
        'max_execution_time' => ini_get('max_execution_time'),
        'memory_limit' => ini_get('memory_limit'),
        'max_file_uploads' => ini_get('max_file_uploads'),
        'max_input_time' => ini_get('max_input_time')
    ]);
});

// Debug route for testing storage access
Route::get('/api/test-storage', function() {
    $storagePath = storage_path('app/public/kyc/agency_logos');
    $files = glob($storagePath . '/*.jpg');
    $publicPath = public_path('storage/kyc/agency_logos');
    $publicFiles = glob($publicPath . '/*.jpg');

    return response()->json([
        'storage_path' => $storagePath,
        'public_path' => $publicPath,
        'storage_files' => $files,
        'public_files' => $publicFiles,
        'symlink_exists' => is_link(public_path('storage')),
        'storage_exists' => is_dir($storagePath),
        'public_storage_exists' => is_dir($publicPath),
        'app_url' => config('app.url'),
        'filesystem_url' => config('filesystems.disks.public.url')
    ]);
});

// Debug route to test specific image access
Route::get('/api/test-image/{filename}', function($filename) {
    $filePath = public_path('storage/kyc/agency_logos/' . $filename);

    if (file_exists($filePath)) {
        return response()->file($filePath);
    } else {
        return response()->json([
            'error' => 'File not found',
            'path' => $filePath,
            'exists' => file_exists($filePath)
        ], 404);
    }
});

require __DIR__.'/auth.php';
