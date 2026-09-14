<?php

namespace App\Services\Excel;

use App\Models\Booking;
use App\Models\Trip;
use App\Support\AfghanDateFormatter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TripExcelExportService
{
    private const STATUS_LABELS = [
        'scheduled' => 'زمان‌بندی شده',
        'boarding' => 'در حال سوار شدن',
        'departed' => 'حرکت کرده',
        'arrived' => 'رسیده',
        'completed' => 'تکمیل شده',
        'cancelled' => 'لغو شده',
        'active' => 'فعال',
        'inactive' => 'غیرفعال',
    ];

    public function exportTripsList(Request $request)
    {
        $query = Trip::with(['route.originCity', 'route.destinationCity', 'company', 'bookings']);
        $this->applyTripFilters($request, $query);

        $trips = $query->orderBy('departure_date', 'desc')
            ->orderBy('departure_time', 'desc')
            ->limit(5000)
            ->get();

        $headers = [
            'کد سفر',
            'شرکت حمل‌ونقل',
            'مبدا',
            'مقصد',
            'تاریخ حرکت',
            'ساعت حرکت',
            'وضعیت',
            'کل صندلی',
            'صندلی آزاد',
            'درصد اشغال',
            'درآمد (افغانی)',
            'تعداد رزرو',
        ];

        $rows = $trips->map(function (Trip $trip) {
            $occupied = max(0, ($trip->total_seats ?? 0) - ($trip->available_seats ?? 0));
            $occupancy = ($trip->total_seats ?? 0) > 0
                ? round(($occupied / $trip->total_seats) * 100, 2)
                : 0;
            $revenue = $trip->bookings->where('status', 'confirmed')->sum('total_amount');

            return [
                $trip->trip_code ?: ('#' . $trip->id),
                $trip->company?->name ?? '—',
                $trip->route?->originCity?->name ?? $trip->route?->origin ?? '—',
                $trip->route?->destinationCity?->name ?? $trip->route?->destination ?? '—',
                AfghanDateFormatter::formatDate($trip->departure_date),
                AfghanDateFormatter::formatTime($trip->departure_time),
                self::STATUS_LABELS[$trip->status] ?? $trip->status,
                $trip->total_seats ?? 0,
                $trip->available_seats ?? 0,
                $occupancy,
                AfghanDateFormatter::formatCurrency($revenue),
                $trip->bookings->count(),
            ];
        })->all();

        $exporter = new RtlExcelExporter();
        $filename = 'trips-' . now()->format('Y-m-d') . '.xlsx';
        $title = 'لیست سفرها — ' . AfghanDateFormatter::formatDateTime(now());

        return $exporter
            ->addSheet($title, $headers, $rows, [16, 22, 14, 14, 18, 14, 14, 12, 12, 12, 16, 12])
            ->streamResponse($filename);
    }

    public function exportAnalytics(Request $request)
    {
        $dateFrom = $request->get('date_from', now()->subDays(30)->format('Y-m-d'));
        $dateTo = $request->get('date_to', now()->format('Y-m-d'));

        $stats = [
            'total_trips' => Trip::whereBetween('departure_date', [$dateFrom, $dateTo])->count(),
            'active_trips' => Trip::whereBetween('departure_date', [$dateFrom, $dateTo])->where('status', 'active')->count(),
            'completed_trips' => Trip::whereBetween('departure_date', [$dateFrom, $dateTo])->where('status', 'completed')->count(),
            'total_revenue' => Booking::whereHas('trip', fn ($q) => $q->whereBetween('departure_date', [$dateFrom, $dateTo]))
                ->where('status', 'confirmed')->sum('total_amount'),
            'total_bookings' => Booking::whereHas('trip', fn ($q) => $q->whereBetween('departure_date', [$dateFrom, $dateTo]))->count(),
        ];

        $revenueByCompany = DB::table('trips')
            ->join('companies', 'trips.company_id', '=', 'companies.id')
            ->join('bookings', 'trips.id', '=', 'bookings.trip_id')
            ->whereBetween('trips.departure_date', [$dateFrom, $dateTo])
            ->where('bookings.status', 'confirmed')
            ->select('companies.name', DB::raw('SUM(bookings.total_amount) as revenue'))
            ->groupBy('companies.id', 'companies.name')
            ->orderByDesc('revenue')
            ->get();

        $tripsByRoute = DB::table('trips')
            ->join('routes', 'trips.route_id', '=', 'routes.id')
            ->leftJoin('cities as origin_cities', 'routes.origin_city_id', '=', 'origin_cities.id')
            ->leftJoin('cities as dest_cities', 'routes.destination_city_id', '=', 'dest_cities.id')
            ->whereBetween('trips.departure_date', [$dateFrom, $dateTo])
            ->select(
                'origin_cities.name as origin',
                'dest_cities.name as destination',
                DB::raw('COUNT(trips.id) as trip_count'),
                DB::raw('AVG(trips.base_price) as avg_price')
            )
            ->groupBy('routes.id', 'origin_cities.name', 'dest_cities.name')
            ->orderByDesc('trip_count')
            ->get();

        $dailyRevenue = DB::table('trips')
            ->join('bookings', 'trips.id', '=', 'bookings.trip_id')
            ->whereBetween('trips.departure_date', [$dateFrom, $dateTo])
            ->where('bookings.status', 'confirmed')
            ->select(
                'trips.departure_date',
                DB::raw('SUM(bookings.total_amount) as revenue'),
                DB::raw('COUNT(bookings.id) as booking_count')
            )
            ->groupBy('trips.departure_date')
            ->orderBy('trips.departure_date')
            ->get();

        $summaryHeaders = ['شاخص', 'مقدار'];
        $summaryRows = [
            ['بازه گزارش', AfghanDateFormatter::formatDate($dateFrom).' تا '.AfghanDateFormatter::formatDate($dateTo)],
            ['کل سفرها', $stats['total_trips']],
            ['سفرهای فعال', $stats['active_trips']],
            ['سفرهای تکمیل‌شده', $stats['completed_trips']],
            ['کل درآمد (افغانی)', AfghanDateFormatter::formatCurrency($stats['total_revenue'])],
            ['کل رزروها', $stats['total_bookings']],
        ];

        $companyRows = $revenueByCompany->map(fn ($row, $i) => [
            $i + 1,
            $row->name,
            AfghanDateFormatter::formatCurrency($row->revenue),
        ])->all();

        $routeRows = $tripsByRoute->map(fn ($row) => [
            ($row->origin ?? '—') . ' ← ' . ($row->destination ?? '—'),
            $row->trip_count,
            AfghanDateFormatter::formatCurrency(round((float) $row->avg_price, 2)),
        ])->all();

        $dailyRows = $dailyRevenue->map(fn ($row) => [
            AfghanDateFormatter::formatDate($row->departure_date),
            AfghanDateFormatter::formatCurrency($row->revenue),
            $row->booking_count,
        ])->all();

        $exporter = new RtlExcelExporter();
        $filename = 'trip-analytics-' . now()->format('Y-m-d') . '.xlsx';
        $title = 'گزارشات سفرها — ' . AfghanDateFormatter::formatDateTime(now());

        return $exporter
            ->addSheet($title, $summaryHeaders, $summaryRows, [28, 24])
            ->addSheet('درآمد شرکت‌ها', ['رتبه', 'شرکت', 'درآمد (افغانی)'], $companyRows, [8, 28, 18])
            ->addSheet('سفرها بر اساس مسیر', ['مسیر', 'تعداد سفر', 'میانگین قیمت (افغانی)'], $routeRows, [30, 14, 20])
            ->addSheet('درآمد روزانه', ['تاریخ', 'درآمد (افغانی)', 'تعداد رزرو'], $dailyRows, [16, 18, 14])
            ->streamResponse($filename);
    }

    private function applyTripFilters(Request $request, $query): void
    {
        if ($request->filled('company_id')) {
            $query->where('trips.company_id', $request->company_id);
        }
        if ($request->filled('route_id')) {
            $query->where('trips.route_id', $request->route_id);
        }
        if ($request->filled('status')) {
            $query->where('trips.status', $request->status);
        }
        if ($request->filled('date_from')) {
            $query->where('trips.departure_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->where('trips.departure_date', '<=', $request->date_to);
        }
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('trip_code', 'like', "%{$search}%")
                    ->orWhereHas('company', fn ($c) => $c->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('route.originCity', fn ($city) => $city->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('route.destinationCity', fn ($city) => $city->where('name', 'like', "%{$search}%"));
            });
        }
    }

    private function formatTime(?string $time): string
    {
        if (! $time) {
            return '—';
        }

        return substr($time, 0, 5);
    }
}
