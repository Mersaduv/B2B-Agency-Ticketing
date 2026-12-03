<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\Booking;
use App\Models\Company;
use App\Models\TopupRequest;
use App\Models\Trip;
use App\Support\DashboardMetrics;
use App\Support\MetricsDbRoutines;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $today = today()->toDateString();
        $from30 = today()->subDays(29)->toDateString();

        $pendingKyc = Agency::query()->whereIn('kyc_status', ['pending', 'under_review'])->count();
        $pendingVerification = Company::query()
            ->where('type', 'transport')
            ->whereIn('verification_status', ['pending', 'under_review'])
            ->count();
        $pendingTopups = TopupRequest::query()->where('status', 'pending')->count();

        $summaryToday = MetricsDbRoutines::platformBookingSummary($today, $today);
        $summary30 = MetricsDbRoutines::platformBookingSummary($from30, $today);

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'agencies' => Agency::count(),
                'pendingKyc' => $pendingKyc,
                'companies' => Company::where('type', 'transport')->count(),
                'pendingVerification' => $pendingVerification,
                'pendingTopups' => $pendingTopups,
                'pendingTopupAmount' => (float) TopupRequest::query()->where('status', 'pending')->sum('amount'),
                'todayBookings' => Booking::query()->whereDate('booking_date', $today)->where('status', '!=', 'cancelled')->count(),
                'todayPaidTickets' => $summaryToday['tickets'],
                'todayGmv' => $summaryToday['gross_revenue'],
                'gmv30' => $summary30['gross_revenue'],
                'paidTickets30' => $summary30['tickets'],
                'upcomingTrips' => Trip::query()->whereDate('departure_date', '>=', $today)->where('status', '!=', 'cancelled')->count(),
                'queue' => $pendingKyc + $pendingVerification + $pendingTopups,
            ],
            'charts' => Inertia::defer(fn () => $this->buildCharts(), 'charts'),
        ]);
    }

    private function buildCharts(): array
    {
        $from14 = today()->subDays(13)->toDateString();
        $from30 = today()->subDays(29)->toDateString();
        $today = today()->toDateString();

        $dailyPaid = collect(MetricsDbRoutines::platformDailyRevenue($from14, $today))
            ->map(fn (array $row) => [
                'date' => $row['date'],
                'day' => $row['date'],
                'amount' => $row['amount'],
                'tickets' => $row['tickets'],
                'count' => $row['tickets'],
            ])
            ->all();

        $kycPie = DashboardMetrics::pie([
            'approved' => 'تأییدشده',
            'under_review' => 'در بررسی',
            'pending' => 'در انتظار',
            'rejected' => 'ردشده',
        ], Agency::query()->select('kyc_status', DB::raw('COUNT(*) as c'))->groupBy('kyc_status')->pluck('c', 'kyc_status'));

        $companyPie = DashboardMetrics::pie([
            'approved' => 'تأییدشده',
            'under_review' => 'در بررسی',
            'pending' => 'در انتظار',
            'rejected' => 'ردشده',
        ], Company::query()
            ->where('type', 'transport')
            ->select('verification_status', DB::raw('COUNT(*) as c'))
            ->groupBy('verification_status')
            ->pluck('c', 'verification_status'));

        $statusPie = DashboardMetrics::pie([
            'confirmed' => 'تأییدشده',
            'pending' => 'در انتظار پرداخت',
            'cancelled' => 'لغوشده',
            'completed' => 'تکمیل‌شده',
        ], MetricsDbRoutines::platformBookingStatusCounts($from30, $today));

        $topupPie = DashboardMetrics::pie([
            'pending' => 'در انتظار',
            'approved' => 'تأییدشده',
            'rejected' => 'ردشده',
        ], TopupRequest::query()->select('status', DB::raw('COUNT(*) as c'))->groupBy('status')->pluck('c', 'status'));

        $topAgencies = collect(MetricsDbRoutines::platformTopAgencies($from30, $today, 6))
            ->map(fn (array $row) => [
                'name' => $row['name'],
                'tickets' => $row['tickets'],
                'revenue' => $row['revenue'],
            ])
            ->values();

        $topCompanies = collect(MetricsDbRoutines::platformTopCompanies($from30, $today, 6))
            ->map(fn (array $row) => [
                'name' => $row['name'],
                'tickets' => $row['tickets'],
                'revenue' => $row['revenue'],
            ])
            ->values();

        return [
            'dailyPaid' => $dailyPaid,
            'kycPie' => $kycPie,
            'companyPie' => $companyPie,
            'statusPie' => $statusPie,
            'topupPie' => $topupPie,
            'topAgencies' => $topAgencies,
            'topCompanies' => $topCompanies,
        ];
    }
}
