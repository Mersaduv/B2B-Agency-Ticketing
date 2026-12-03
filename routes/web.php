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
use App\Http\Controllers\Agency\WalletController;
use App\Http\Controllers\Admin\WalletManagementController;
use App\Http\Controllers\Admin\ManifestController;
use App\Http\Controllers\Api\ImageUploadController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    if (auth()->check()) {
        $user = auth()->user();

        if ($user->isSuperAdmin() || $user->isAdmin()) {
            return redirect()->route('admin.dashboard');
        }

        if ($user->isAgencyUser()) {
            return redirect()->route('dashboard');
        }

        if ($user->isTransportUser()) {
            return redirect()->route('transport.dashboard');
        }
    }

    return app(\App\Http\Controllers\Auth\AuthenticatedSessionController::class)->create();
});

// Public routes for bus search
Route::get('/bus/{slug}', [PublicController::class, 'showRoute'])->name('bus.route');

// Agency registration routes
Route::get('/agency/register', [App\Http\Controllers\AgencyRegistrationController::class, 'show'])->name('agency.register');
Route::post('/agency/register', [App\Http\Controllers\AgencyRegistrationController::class, 'store'])
    ->middleware('throttle:5,60')
    ->name('agency.register.store');

// Transport Company registration routes
// Registration Selection Page
Route::get('/register/select', function () {
    return Inertia::render('Register/Index');
})->name('register.select');

Route::get('/transport/register', [App\Http\Controllers\TransportRegistrationController::class, 'show'])->name('transport.register');
Route::post('/transport/register', [App\Http\Controllers\TransportRegistrationController::class, 'store'])
    ->middleware('throttle:5,60')
    ->name('transport.register.store');

Route::get('/api/cities', [App\Http\Controllers\Api\CityController::class, 'index'])->name('api.cities');
Route::get('/api/cities/search', [App\Http\Controllers\Api\CityController::class, 'search'])->name('api.cities.search');

// API routes for provinces
Route::get('/api/provinces', [App\Http\Controllers\Api\ProvinceController::class, 'index'])->name('api.provinces');
Route::get('/api/provinces/search', [App\Http\Controllers\Api\ProvinceController::class, 'search'])->name('api.provinces.search');

// Admin routes - Only admin can access
Route::prefix('admin')->middleware(['auth', 'role:admin,super_admin', 'log.activity'])->group(function () {
    Route::get('/', [App\Http\Controllers\Admin\DashboardController::class, 'index'])->name('admin.dashboard');
    Route::get('/dashboard', [App\Http\Controllers\Admin\DashboardController::class, 'index'])->name('admin.dashboard.show');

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
    Route::post('/agencies/{agency}/kyc/approve', [AgencyManagementController::class, 'approveKyc'])->middleware('permission:admin.kyc.review')->name('admin.agencies.kyc.approve');
    Route::post('/agencies/{agency}/kyc/reject', [AgencyManagementController::class, 'rejectKyc'])->middleware('permission:admin.kyc.review')->name('admin.agencies.kyc.reject');
    Route::post('/agencies/{agency}/kyc/status', [AgencyManagementController::class, 'updateKycStatus'])->middleware('permission:admin.kyc.review')->name('admin.agencies.kyc.status');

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

    // System operation reports (سه پنل)
    Route::get('/system-reports', [App\Http\Controllers\Admin\SystemReportController::class, 'index'])->name('admin.system-reports.index');
    Route::get('/system-reports/{operationLog}', [App\Http\Controllers\Admin\SystemReportController::class, 'show'])->name('admin.system-reports.show');

    // Impersonation Routes
    Route::middleware(['permission:admin.impersonation.use'])->group(function () {
        Route::get('/impersonation', [App\Http\Controllers\Admin\ImpersonationController::class, 'index'])->name('admin.impersonation.index');
        Route::post('/impersonation/start', [App\Http\Controllers\Admin\ImpersonationController::class, 'start'])->name('admin.impersonation.start');
        Route::post('/impersonation/stop', [App\Http\Controllers\Admin\ImpersonationController::class, 'stop'])->name('admin.impersonation.stop');
    });

    // Transport Companies Management
    Route::get('/transport-companies', [App\Http\Controllers\Admin\TransportCompanyController::class, 'index'])->name('admin.transport-companies.index');
    Route::get('/transport-companies/users', [App\Http\Controllers\Admin\TransportCompanyController::class, 'users'])->name('admin.transport-companies.users');
    Route::get('/transport-companies/verification/review', [App\Http\Controllers\Admin\TransportCompanyController::class, 'verificationReview'])->name('admin.transport-companies.verification-review');
    Route::get('/transport-companies/{company}', [App\Http\Controllers\Admin\TransportCompanyController::class, 'show'])->name('admin.transport-companies.show');
    Route::put('/transport-companies/{company}', [App\Http\Controllers\Admin\TransportCompanyController::class, 'update'])->name('admin.transport-companies.update');
    Route::post('/transport-companies/{company}/approve', [App\Http\Controllers\Admin\TransportCompanyController::class, 'approve'])->name('admin.transport-companies.approve');
    Route::post('/transport-companies/{company}/reject', [App\Http\Controllers\Admin\TransportCompanyController::class, 'reject'])->name('admin.transport-companies.reject');
    Route::post('/transport-companies/{company}/suspend', [App\Http\Controllers\Admin\TransportCompanyController::class, 'suspend'])->name('admin.transport-companies.suspend');
    Route::post('/transport-companies/{company}/unsuspend', [App\Http\Controllers\Admin\TransportCompanyController::class, 'unsuspend'])->name('admin.transport-companies.unsuspend');

    Route::post('/transport-companies/{company}/approve-verification', [App\Http\Controllers\Admin\TransportCompanyController::class, 'approveVerification'])->name('admin.transport-companies.approve-verification');
    Route::post('/transport-companies/{company}/reject-verification', [App\Http\Controllers\Admin\TransportCompanyController::class, 'rejectVerification'])->name('admin.transport-companies.reject-verification');
    Route::post('/transport-companies/{company}/under-review', [App\Http\Controllers\Admin\TransportCompanyController::class, 'setUnderReview'])->name('admin.transport-companies.under-review');

    // Wallet Management Routes
    Route::prefix('wallet')->middleware(['wallet.security', 'permission:admin.wallet.manage'])->group(function () {
        Route::get('/stats', [WalletManagementController::class, 'walletStats'])->name('admin.wallet.stats');
        Route::get('/topup-requests', [WalletManagementController::class, 'topupRequests'])->name('admin.wallet.topup-requests.index');
        Route::get('/topup-requests/{id}', [WalletManagementController::class, 'getTopupRequest'])->name('admin.wallet.topup-requests.show');
        Route::post('/topup-requests/{id}/approve', [WalletManagementController::class, 'approveTopupRequest'])->name('admin.wallet.topup-requests.approve');
        Route::post('/topup-requests/{id}/reject', [WalletManagementController::class, 'rejectTopupRequest'])->name('admin.wallet.topup-requests.reject');
        Route::get('/transactions', [WalletManagementController::class, 'transactions'])->name('admin.wallet.transactions.index');
        Route::get('/transactions/export', [WalletManagementController::class, 'exportTransactions'])->name('admin.wallet.transactions.export');
        Route::post('/transactions/{id}/reverse', [WalletManagementController::class, 'reverseTransaction'])->name('admin.wallet.transactions.reverse');
    });

    // Trip Management Routes
    Route::prefix('trips')->group(function () {
        Route::get('/', [App\Http\Controllers\Admin\TripController::class, 'index'])->name('admin.trips.index');
        Route::get('/analytics', [App\Http\Controllers\Admin\TripController::class, 'analytics'])->name('admin.trips.analytics');
        Route::get('/export/data', [App\Http\Controllers\Admin\TripController::class, 'export'])->name('admin.trips.export');
        Route::get('/analytics/export', [App\Http\Controllers\Admin\TripController::class, 'exportAnalytics'])->name('admin.trips.analytics.export');
        Route::get('/api/stats', [App\Http\Controllers\Admin\TripController::class, 'getStats'])->name('admin.trips.stats');
        Route::get('/{trip}', [App\Http\Controllers\Admin\TripController::class, 'show'])->name('admin.trips.show');
        Route::post('/{trip}/status', [App\Http\Controllers\Admin\TripController::class, 'updateStatus'])->name('admin.trips.update-status');
    });

    // Cities Management Routes
    Route::get('/cities', [CityController::class, 'index'])->name('admin.cities.index');
    Route::post('/cities', [CityController::class, 'store'])->name('admin.cities.store');
    Route::put('/cities/{city}', [CityController::class, 'update'])->name('admin.cities.update');
    Route::delete('/cities/{city}', [CityController::class, 'destroy'])->name('admin.cities.destroy');

    // Booking Management Routes (All Tickets)
    Route::prefix('bookings')->group(function () {
        Route::get('/', [App\Http\Controllers\Admin\BookingController::class, 'index'])->name('admin.bookings.index');
        Route::get('/export/data', [App\Http\Controllers\Admin\BookingController::class, 'export'])->name('admin.bookings.export');
        Route::get('/api/analytics', [App\Http\Controllers\Admin\BookingController::class, 'analytics'])->name('admin.bookings.analytics');
        Route::post('/bulk/update-status', [App\Http\Controllers\Admin\BookingController::class, 'bulkUpdateStatus'])->name('admin.bookings.bulk-update-status');
        Route::get('/{id}/download', [App\Http\Controllers\Admin\BookingController::class, 'download'])->name('admin.bookings.download');
        Route::get('/{id}', [App\Http\Controllers\Admin\BookingController::class, 'show'])->name('admin.bookings.show');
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

    Route::get('/finance/settlements', [App\Http\Controllers\Admin\FinanceController::class, 'settlements'])->name('admin.finance.settlements');
    Route::get('/finance/settlements/{id}', [App\Http\Controllers\Admin\FinanceController::class, 'showSettlement'])->name('admin.finance.settlements.show');
    Route::post('/finance/settlements/{id}/approve', [App\Http\Controllers\Admin\FinanceController::class, 'approveSettlement'])->name('admin.finance.settlements.approve');
    Route::post('/finance/settlements/{id}/pay', [App\Http\Controllers\Admin\FinanceController::class, 'markSettlementPaid'])->name('admin.finance.settlements.pay');
    Route::get('/finance/reconciliation', [App\Http\Controllers\Admin\FinanceController::class, 'reconciliation'])->name('admin.finance.reconciliation');
    Route::post('/finance/reconciliation/cases/{case}/comment', [App\Http\Controllers\Admin\FinanceController::class, 'commentReconciliationCase'])->name('admin.finance.reconciliation.comment');
    Route::post('/finance/reconciliation/cases/{case}/assign', [App\Http\Controllers\Admin\FinanceController::class, 'assignReconciliationCase'])->name('admin.finance.reconciliation.assign');
    Route::post('/finance/reconciliation/cases/{case}/status', [App\Http\Controllers\Admin\FinanceController::class, 'updateReconciliationCaseStatus'])->name('admin.finance.reconciliation.status');
    Route::get('/finance/reconciliation/{agency}', [App\Http\Controllers\Admin\FinanceController::class, 'showReconciliation'])->name('admin.finance.reconciliation.show');
    Route::post('/finance/reconciliation/{agency}/open-case', [App\Http\Controllers\Admin\FinanceController::class, 'openReconciliationCase'])->name('admin.finance.reconciliation.open-case');
    Route::post('/finance/reconciliation/{agency}/rebuild', [App\Http\Controllers\Admin\FinanceController::class, 'rebuildReconciliation'])->name('admin.finance.reconciliation.rebuild');
    Route::post('/finance/reconciliation/{agency}/adjust', [App\Http\Controllers\Admin\FinanceController::class, 'adjustReconciliation'])->name('admin.finance.reconciliation.adjust');
    Route::post('/finance/reconciliation/{agency}/write-off', [App\Http\Controllers\Admin\FinanceController::class, 'writeOffReconciliation'])->name('admin.finance.reconciliation.write-off');
    Route::get('/reports', [App\Http\Controllers\Admin\ReportController::class, 'index'])->name('admin.reports.index');
    Route::get('/support/tickets', [App\Http\Controllers\Admin\SupportTicketController::class, 'index'])->name('admin.support.index');
    Route::get('/support/tickets/{ticket}', [App\Http\Controllers\Admin\SupportTicketController::class, 'show'])->name('admin.support.show');
    Route::post('/support/tickets/{ticket}/reply', [App\Http\Controllers\Admin\SupportTicketController::class, 'reply'])->name('admin.support.reply');
    Route::patch('/support/tickets/{ticket}/status', [App\Http\Controllers\Admin\SupportTicketController::class, 'updateStatus'])->name('admin.support.update-status');

});

// Transport Operator routes - Only transport company users can access
Route::prefix('transport')->middleware(['auth', 'role:transport_admin,transport_manager', 'transport.verification', 'log.activity'])->group(function () {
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

    Route::redirect('/fleet/maintenance', '/transport/fleet/vehicles')->name('transport.fleet.maintenance');

    // Routes Management
    Route::get('/routes', [App\Http\Controllers\Transport\RouteController::class, 'index'])->name('transport.routes.index');
    Route::get('/routes/create', [App\Http\Controllers\Transport\RouteController::class, 'create'])->name('transport.routes.create');
    Route::post('/routes', [App\Http\Controllers\Transport\RouteController::class, 'store'])->name('transport.routes.store');
    Route::get('/routes/analytics', [App\Http\Controllers\Transport\RouteController::class, 'analytics'])->name('transport.routes.analytics');
    Route::redirect('/routes/schedule', '/transport/trips/upcoming')->name('transport.routes.schedule');
    Route::redirect('/routes/planning', '/transport/planning')->name('transport.routes.planning');
    Route::get('/routes/{route}', [App\Http\Controllers\Transport\RouteController::class, 'show'])->name('transport.routes.show');
    Route::get('/routes/{route}/edit', [App\Http\Controllers\Transport\RouteController::class, 'edit'])->name('transport.routes.edit');
    Route::put('/routes/{route}', [App\Http\Controllers\Transport\RouteController::class, 'update'])->name('transport.routes.update');
    Route::delete('/routes/{route}', [App\Http\Controllers\Transport\RouteController::class, 'destroy'])->name('transport.routes.destroy');

    // Terminals (ایستگاه‌ها و ترمینال‌ها)
    Route::get('/terminals', [App\Http\Controllers\Transport\TerminalController::class, 'index'])->name('transport.terminals.index');
    Route::get('/terminals/create', [App\Http\Controllers\Transport\TerminalController::class, 'create'])->name('transport.terminals.create');
    Route::post('/terminals', [App\Http\Controllers\Transport\TerminalController::class, 'store'])->name('transport.terminals.store');
    Route::get('/terminals/{terminal}/edit', [App\Http\Controllers\Transport\TerminalController::class, 'edit'])->name('transport.terminals.edit');
    Route::put('/terminals/{terminal}', [App\Http\Controllers\Transport\TerminalController::class, 'update'])->name('transport.terminals.update');
    Route::delete('/terminals/{terminal}', [App\Http\Controllers\Transport\TerminalController::class, 'destroy'])->name('transport.terminals.destroy');
    // سازگاری با لینک قدیمی سایدبار
    Route::redirect('/routes/stops', '/transport/terminals')->name('transport.routes.stops');

    // Trips Management
    Route::get('/trips/upcoming', [App\Http\Controllers\Transport\TripController::class, 'upcoming'])->name('transport.trips.upcoming');
    Route::get('/trips/cancelled', [App\Http\Controllers\Transport\TripController::class, 'cancelled'])->name('transport.trips.cancelled');
    Route::get('/trips/cancel/search', [App\Http\Controllers\Transport\TripController::class, 'searchForCancel'])->name('transport.trips.cancel.search');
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
    Route::put('/inventory/hold-rules', [App\Http\Controllers\Transport\InventoryController::class, 'updateHoldRules'])->name('transport.inventory.hold-rules.update');
    Route::get('/inventory/blocked-seats', [App\Http\Controllers\Transport\InventoryController::class, 'blockedSeats'])->name('transport.inventory.blocked-seats');
    Route::post('/inventory/seats/{seat}/toggle-block', [App\Http\Controllers\Transport\InventoryController::class, 'toggleBlock'])->name('transport.inventory.toggle-block');

    Route::redirect('/pricing/base-fares', '/transport/pricing/commission')->name('transport.pricing.base-fares');
    Route::redirect('/pricing/dynamic', '/transport/pricing/commission')->name('transport.pricing.dynamic');
    Route::redirect('/pricing/discounts', '/transport/pricing/commission')->name('transport.pricing.discounts');
    Route::get('/pricing/commission', [App\Http\Controllers\Transport\PricingController::class, 'commission'])->name('transport.pricing.commission');
    Route::put('/pricing/commission/default', [App\Http\Controllers\Transport\PricingController::class, 'updateDefaultCommission'])->name('transport.pricing.commission.default');
    Route::put('/pricing/commission/schedules/{schedule}', [App\Http\Controllers\Transport\PricingController::class, 'updateScheduleCommission'])->name('transport.pricing.commission.schedule');
    Route::put('/pricing/commission/trips/{trip}', [App\Http\Controllers\Transport\PricingController::class, 'updateTripCommission'])->name('transport.pricing.commission.trip');

    // Bookings ledger
    Route::get('/bookings', [App\Http\Controllers\Transport\BookingController::class, 'index'])->name('transport.bookings.index');
    Route::get('/bookings/{id}/download', [App\Http\Controllers\Transport\BookingController::class, 'download'])->name('transport.bookings.download');
    Route::get('/bookings/{id}', [App\Http\Controllers\Transport\BookingController::class, 'show'])->name('transport.bookings.show');
    Route::post('/bookings/{id}/cancel', [App\Http\Controllers\Transport\BookingController::class, 'cancel'])->name('transport.bookings.cancel');

    // CRM & Support
    Route::get('/crm/agencies', [App\Http\Controllers\Transport\CrmController::class, 'agencies'])->name('transport.crm.agencies');
    Route::get('/crm/agencies/{agencyId}', [App\Http\Controllers\Transport\CrmController::class, 'showAgency'])->name('transport.crm.agencies.show');
    Route::get('/support', [App\Http\Controllers\Transport\SupportController::class, 'index'])->name('transport.support.index');
    Route::post('/support', [App\Http\Controllers\Transport\SupportController::class, 'store'])->name('transport.support.store');
    Route::get('/support/{ticket}', [App\Http\Controllers\Transport\SupportController::class, 'show'])->name('transport.support.show');
    Route::post('/support/{ticket}/reply', [App\Http\Controllers\Transport\SupportController::class, 'reply'])->name('transport.support.reply');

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
    Route::get('/finance/settlements', [App\Http\Controllers\Transport\FinanceController::class, 'settlements'])->name('transport.finance.settlements');
    Route::post('/finance/settlements', [App\Http\Controllers\Transport\FinanceController::class, 'closeSettlement'])->name('transport.finance.settlements.close');
    Route::get('/finance/settlements/preview', [App\Http\Controllers\Transport\FinanceController::class, 'previewSettlement'])->name('transport.finance.settlements.preview');
    Route::get('/finance/settlements/{id}', [App\Http\Controllers\Transport\FinanceController::class, 'showSettlement'])->name('transport.finance.settlements.show');
    Route::get('/finance/payouts', [App\Http\Controllers\Transport\FinanceController::class, 'payouts'])->name('transport.finance.payouts');
    Route::get('/finance/invoices', [App\Http\Controllers\Transport\FinanceController::class, 'invoices'])->name('transport.finance.invoices');
    Route::get('/finance/refunds', [App\Http\Controllers\Transport\FinanceController::class, 'refunds'])->name('transport.finance.refunds');
    Route::post('/finance/refunds/{id}/cancel', [App\Http\Controllers\Transport\FinanceController::class, 'cancelBooking'])->name('transport.finance.refunds.cancel');

    // Reports & Analytics
    Route::get('/reports/occupancy', [App\Http\Controllers\Transport\ReportController::class, 'occupancy'])->name('transport.reports.occupancy');
    Route::get('/reports/revenue', [App\Http\Controllers\Transport\ReportController::class, 'revenue'])->name('transport.reports.revenue');
    Route::get('/reports/agencies', [App\Http\Controllers\Transport\ReportController::class, 'agencies'])->name('transport.reports.agencies');
    Route::get('/reports/routes', [App\Http\Controllers\Transport\ReportController::class, 'routes'])->name('transport.reports.routes');
    Route::get('/reports/driver-performance', [App\Http\Controllers\Transport\ReportController::class, 'driverPerformance'])->name('transport.reports.driver-performance');
    Route::get('/reports/export', [App\Http\Controllers\Transport\ReportController::class, 'export'])->name('transport.reports.export');
    Route::get('/communications/passengers', [App\Http\Controllers\Transport\SettingsController::class, 'passengerNotifications'])->name('transport.communications.passengers');
    Route::get('/marketing/ads', [App\Http\Controllers\Transport\SettingsController::class, 'advertising'])->name('transport.marketing.ads');

    // Compliance & Documents
    Route::get('/compliance/certificates', [App\Http\Controllers\Transport\ComplianceController::class, 'certificates'])->name('transport.compliance.certificates');
    Route::get('/compliance/audit-trail', [App\Http\Controllers\Transport\ComplianceController::class, 'auditTrail'])->name('transport.compliance.audit-trail');

    // Staff Management Routes
    Route::get('/staff', [App\Http\Controllers\Transport\StaffController::class, 'index'])->name('transport.staff.index');
    Route::get('/staff/create', [App\Http\Controllers\Transport\StaffController::class, 'create'])->name('transport.staff.create');
    Route::post('/staff', [App\Http\Controllers\Transport\StaffController::class, 'store'])->name('transport.staff.store');
    Route::get('/staff/verification', [App\Http\Controllers\Transport\VerificationController::class, 'index'])->name('transport.staff.verification');
    Route::post('/staff/verification', [App\Http\Controllers\Transport\VerificationController::class, 'store'])->name('transport.staff.verification.store');
    Route::put('/staff/verification', [App\Http\Controllers\Transport\VerificationController::class, 'update'])->name('transport.staff.verification.update');
    Route::redirect('/staff/company-profile', '/profile')->name('transport.staff.company-profile');
    Route::get('/staff/users-roles', [App\Http\Controllers\Transport\SettingsController::class, 'usersRoles'])->name('transport.staff.users-roles');
    Route::get('/staff/{staff}/edit', [App\Http\Controllers\Transport\StaffController::class, 'edit'])->name('transport.staff.edit');
    Route::put('/staff/{staff}', [App\Http\Controllers\Transport\StaffController::class, 'update'])->name('transport.staff.update');
    Route::put('/staff/{staff}/status', [App\Http\Controllers\Transport\StaffController::class, 'updateStatus'])->name('transport.staff.update-status');
    Route::delete('/staff/{staff}', [App\Http\Controllers\Transport\StaffController::class, 'destroy'])->name('transport.staff.destroy');

    // Settings
    Route::get('/settings/notifications', [App\Http\Controllers\Transport\SettingsController::class, 'notifications'])->name('transport.settings.notifications');
    Route::get('/settings/audit-logs', [App\Http\Controllers\Transport\SettingsController::class, 'auditLogs'])->name('transport.settings.audit-logs');

    Route::redirect('/schedules', '/transport/trips/upcoming')->name('transport.schedules.index');
    Route::redirect('/schedules/create', '/transport/trips/create')->name('transport.schedules.create');

    // Planning Management
    Route::prefix('planning')->name('transport.planning.')->group(function () {
        Route::get('/', [App\Http\Controllers\Transport\PlanningController::class, 'index'])->name('index');
        Route::get('/routes', [App\Http\Controllers\Transport\PlanningController::class, 'routes'])->name('routes');
        Route::get('/vehicles', [App\Http\Controllers\Transport\PlanningController::class, 'vehicles'])->name('vehicles');
        Route::get('/drivers', [App\Http\Controllers\Transport\PlanningController::class, 'drivers'])->name('drivers');
        Route::get('/capacity', [App\Http\Controllers\Transport\PlanningController::class, 'capacity'])->name('capacity');
        Route::get('/revenue', [App\Http\Controllers\Transport\PlanningController::class, 'revenue'])->name('revenue');
        Route::get('/report', [App\Http\Controllers\Transport\PlanningController::class, 'report'])->name('report');
    });

    Route::redirect('/schedule', '/transport/trips/upcoming');
    Route::redirect('/verification', '/staff/verification');
    Route::redirect('/settings/company-profile', '/profile');
    Route::redirect('/routes/schedule', '/transport/trips/upcoming');
    Route::redirect('/settings/users-roles', '/staff/users-roles');
});

// Agency routes - Only agency users can access
Route::prefix('agency')->middleware(['auth', 'role:agency_manager,agency_agent,agency_counter', 'agency.verification', 'log.activity'])->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('agency.dashboard');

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

    // Wallet Management Routes
    Route::prefix('wallet')->middleware(['wallet.security'])->group(function () {
        Route::get('/', [WalletController::class, 'index'])->middleware('permission:wallet.view')->name('agency.wallet.index');
        Route::get('/transactions', [WalletController::class, 'transactions'])->middleware('permission:wallet.transactions.view')->name('agency.wallet.transactions');
        Route::get('/transactions/export', [WalletController::class, 'exportTransactions'])->middleware('permission:wallet.transactions.view')->name('agency.wallet.transactions.export');
        Route::get('/topup-requests/create', [WalletController::class, 'createTopupRequestForm'])->middleware('permission:wallet.topup')->name('agency.wallet.topup-requests.create-form');
        Route::post('/topup-requests', [WalletController::class, 'createTopupRequest'])->middleware('permission:wallet.topup')->name('agency.wallet.topup-requests.create');
        Route::get('/topup-requests', [WalletController::class, 'topupRequests'])->middleware('permission:wallet.topup')->name('agency.wallet.topup-requests.index');
        Route::get('/topup-requests/{id}', [WalletController::class, 'getTopupRequest'])->middleware('permission:wallet.topup')->name('agency.wallet.topup-requests.show');
    });

    // Cancel route without wallet security middleware to avoid CSRF issues
    Route::delete('/wallet/topup-requests/{id}', [WalletController::class, 'cancelTopupRequest'])
        ->middleware('permission:wallet.topup')
        ->name('agency.wallet.topup-requests.cancel');

    // Booking Management Routes
    Route::prefix('bookings')->group(function () {
        Route::get('/', [App\Http\Controllers\Agency\BookingController::class, 'index'])->middleware('permission:bookings.view')->name('agency.bookings.index');
        Route::redirect('/search', '/agency/bookings/create');
        Route::get('/create', [App\Http\Controllers\Agency\BookingController::class, 'create'])->middleware('permission:bookings.create')->name('agency.bookings.create');
        Route::get('/holds', [App\Http\Controllers\Agency\HoldController::class, 'index'])->middleware('permission:bookings.create')->name('agency.bookings.holds');
        Route::post('/search-trips', [App\Http\Controllers\Agency\BookingController::class, 'searchTrips'])->middleware('permission:bookings.create')->name('agency.bookings.search-trips');
        Route::post('/materialize-trip', [App\Http\Controllers\Agency\BookingController::class, 'materializeTrip'])->middleware('permission:bookings.create')->name('agency.bookings.materialize-trip');
        Route::get('/trips/{trip}/seats', [App\Http\Controllers\Agency\BookingController::class, 'getSeats'])->middleware('permission:bookings.create')->name('agency.bookings.trips.seats');
        Route::post('/hold-seat', [App\Http\Controllers\Agency\BookingController::class, 'holdSeat'])->middleware('permission:bookings.create')->name('agency.bookings.hold-seat');
        Route::post('/release-seat', [App\Http\Controllers\Agency\BookingController::class, 'releaseSeat'])->middleware('permission:bookings.create')->name('agency.bookings.release-seat');
        Route::post('/', [App\Http\Controllers\Agency\BookingController::class, 'store'])->middleware('permission:bookings.create')->name('agency.bookings.store');
        Route::post('/batch', [App\Http\Controllers\Agency\BookingController::class, 'storeBatch'])->middleware('permission:bookings.create')->name('agency.bookings.store.batch');
        Route::get('/api/bookings', [App\Http\Controllers\Agency\BookingController::class, 'getBookings'])->middleware('permission:bookings.view')->name('agency.bookings.api');
        Route::get('/api/routes', [App\Http\Controllers\Agency\BookingController::class, 'getRoutes'])->middleware('permission:bookings.create')->name('agency.bookings.routes');
        Route::get('/api/companies', [App\Http\Controllers\Agency\BookingController::class, 'getCompanies'])->middleware('permission:bookings.create')->name('agency.bookings.companies');
        Route::get('/{id}', [App\Http\Controllers\Agency\BookingController::class, 'show'])->middleware('permission:bookings.view')->name('agency.bookings.show');
        Route::get('/{id}/download', [App\Http\Controllers\Agency\BookingController::class, 'download'])->middleware('permission:bookings.view')->name('agency.bookings.download');
        Route::get('/{id}/print', [App\Http\Controllers\Agency\BookingController::class, 'print'])->middleware('permission:bookings.view')->name('agency.bookings.print');
        Route::post('/{id}/confirm', [App\Http\Controllers\Agency\BookingController::class, 'confirm'])->middleware('permission:bookings.create')->name('agency.bookings.confirm');
        Route::post('/{id}/cancel', [App\Http\Controllers\Agency\BookingController::class, 'cancel'])->middleware('permission:bookings.cancel')->name('agency.bookings.cancel');
    });

    Route::redirect('/profile/company', '/agency/kyc');
    Route::get('/reports', [App\Http\Controllers\Agency\ReportController::class, 'index'])->name('agency.reports.index');
    Route::get('/support', [App\Http\Controllers\Agency\SupportController::class, 'index'])->name('agency.support.index');
    Route::post('/support', [App\Http\Controllers\Agency\SupportController::class, 'store'])->name('agency.support.store');
    Route::get('/support/{ticket}', [App\Http\Controllers\Agency\SupportController::class, 'show'])->name('agency.support.show');
    Route::post('/support/{ticket}/reply', [App\Http\Controllers\Agency\SupportController::class, 'reply'])->name('agency.support.reply');
    Route::post('/support/{ticket}/close', [App\Http\Controllers\Agency\SupportController::class, 'close'])->name('agency.support.close');

});

// Agency dashboard - Only agency users can access (KYC lock enforced by agency.verification)
Route::get('/dashboard', [DashboardController::class, 'index'])
    ->middleware(['auth', 'role:agency_manager,agency_agent,agency_counter', 'agency.verification'])
    ->name('dashboard');

Route::middleware(['auth', 'agency.verification'])->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

Route::middleware('auth')->group(function () {
    Route::post('/logout', [App\Http\Controllers\Auth\AuthenticatedSessionController::class, 'destroy'])->name('logout');
});

// Image upload (CSRF required; axios/csrfFetch send X-XSRF-TOKEN)
Route::middleware(['auth', 'agency.verification'])->group(function () {
    Route::post('/api/upload-image', [ImageUploadController::class, 'upload'])
        ->middleware('throttle:30,1')
        ->name('api.upload-image');
    Route::delete('/api/delete-image', [ImageUploadController::class, 'delete'])
        ->middleware('throttle:30,1')
        ->name('api.delete-image');
});

require __DIR__.'/auth.php';
